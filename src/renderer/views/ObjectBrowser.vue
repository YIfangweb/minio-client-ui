<template>
  <div>
    <a-page-header
      :title="bucket"
      :sub-title="currentPath"
      @back="goBack"
      class="object-header"
    >
      <template #extra>
         <a-button @click="openCreateFolderModal">
            <folder-add-outlined /> {{ $t('object.createFolder') }}
         </a-button>
         <a-button type="primary" @click="handleUploadClick">
            <upload-outlined /> {{ $t('object.upload') }}
         </a-button>
        <a-button @click="fetchObjects">{{ $t('object.refresh') }}</a-button>
      </template>
    </a-page-header>

    <a-modal
      v-model:open="showCreateFolderModal"
      :title="$t('object.createFolder')"
      @ok="handleCreateFolder"
      :confirmLoading="createFolderLoading"
    >
      <a-form layout="vertical">
        <a-form-item :label="$t('object.folderName')" required>
          <a-input v-model:value="newFolderName" :placeholder="$t('object.folderNamePlaceholder')" @pressEnter="handleCreateFolder" />
        </a-form-item>
      </a-form>
    </a-modal>

    <a-breadcrumb style="margin: 16px">
      <a-breadcrumb-item><a @click="navigateToRoot">{{ $t('object.root') }}</a></a-breadcrumb-item>
      <a-breadcrumb-item v-for="(part, index) in pathParts" :key="index">
         <a @click="navigateTo(index)">{{ part }}</a>
      </a-breadcrumb-item>
    </a-breadcrumb>

    <a-table :columns="columns" :data-source="objects" :loading="loading" row-key="key" :pagination="false">
      <template #bodyCell="{ column, record }">
         <template v-if="column.key === 'key'">
             <template v-if="record.type === 'folder'">
                 <a @click="enterFolder(record)" class="folder-link">
                    <folder-outlined /> {{ record.name }}
                 </a>
             </template>
             <template v-else>
                 <span class="file-item">
                    <file-outlined /> {{ record.name }}
                 </span>
             </template>
         </template>
         <template v-else-if="column.key === 'size'">
             {{ formatSize(record.size) }}
         </template>
         <template v-else-if="column.key === 'lastModified'">
             {{ formatDate(record.lastModified) }}
         </template>
         <template v-else-if="column.key === 'action'">
            <a-space>
                <a-button v-if="record.type !== 'folder'" type="link" size="small" style="color: var(--text-color)">{{ $t('object.download') }}</a-button>
                <a-popconfirm :title="$t('object.deleteConfirm')" @confirm="deleteObject(record)">
                    <a-button type="link" danger size="small">{{ $t('object.delete') }}</a-button>
                </a-popconfirm>
            </a-space>
         </template>
      </template>
    </a-table>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { message } from 'ant-design-vue';
import { FolderOutlined, FileOutlined, UploadOutlined, LoadingOutlined, FolderAddOutlined } from '@ant-design/icons-vue';

import dayjs from 'dayjs';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();

const alias = computed(() => route.params.alias as string);
const bucket = computed(() => route.params.bucket as string);
// prefix is array in vue-router 4 if defined as *
const prefixParam = computed(() => route.params.prefix); 
const currentPrefix = computed(() => {
    if (!prefixParam.value) return '';
    return Array.isArray(prefixParam.value) ? prefixParam.value.join('/') : prefixParam.value;
});

const currentPath = computed(() => `${alias.value}/${bucket.value}/${currentPrefix.value}`);

const pathParts = computed(() => {
    return currentPrefix.value ? currentPrefix.value.split('/').filter(Boolean) : [];
});

interface MinioObject {
    key: string; // full path key
    name: string; // display name
    lastModified: string;
    size: number;
    type: 'folder' | 'file';
    isLoadingSize?: boolean; // New property to track size loading state
}

const loading = ref(false);
const objects = ref<MinioObject[]>([]);
const showCreateFolderModal = ref(false);
const newFolderName = ref('');
const createFolderLoading = ref(false);

const columns = computed(() => [
  { title: t('bucket.name'), key: 'key', dataIndex: 'key' },
  { title: t('bucket.size'), key: 'size', dataIndex: 'size' },
  { title: t('bucket.lastModified'), key: 'lastModified', dataIndex: 'lastModified' },
  { title: t('bucket.action'), key: 'action' }
]);

const formatDate = (date: string) => {
    if (!date) return '--';
    return dayjs(date).format('YYYY-MM-DD HH:mm:ss');
}

const fetchObjects = async () => {
    loading.value = true;
    try {
        let target = `${alias.value}/${bucket.value}`;
        if (currentPrefix.value) {
            target += `/${currentPrefix.value}`;
        }
        
        // Ensure target ends with / if we are looking for directory content
        if (currentPrefix.value && !target.endsWith('/')) {
             target += '/';
        }

        const result = await window.mc.ls(target);
        if (result.status === 'success') {
            const data = Array.isArray(result.data) ? result.data : (result.data ? [result.data] : []);
            objects.value = data.map((item: any) => {
                const key = item.key;
                let name = key;
                // If in subfolder, key includes prefix. We need to extract just the name.
                if (currentPrefix.value) {
                    const prefix = currentPrefix.value.endsWith('/') ? currentPrefix.value : currentPrefix.value + '/';
                    if (key.startsWith(prefix)) {
                        name = key.substring(prefix.length);
                    }
                }
                
                const isFolder = item.type === 'folder' || key.endsWith('/');
                if (isFolder && name.endsWith('/')) {
                    name = name.slice(0, -1);
                }

                return {
                    key: item.key,
                    name: name,
                    lastModified: item.lastModified,
                    size: isFolder ? -1 : item.size, // Initialize folder size as -1 (unknown/loading)
                    type: isFolder ? 'folder' : 'file',
                    isLoadingSize: false // Default false, set true when we start fetching
                };
            });

            // Fetch folder sizes
            fetchFolderSizes(objects.value.filter(o => o.type === 'folder'));

        } else {
             objects.value = [];
        }
    } catch (e) {
        console.error(e);
        objects.value = [];
    } finally {
        loading.value = false;
    }
}

const fetchFolderSizes = async (folders: MinioObject[]) => {
    for (const folder of folders) {
        folder.isLoadingSize = true;
        try {
            // mc du <alias>/<bucket>/<prefix>/<folder>
            let target = `${alias.value}/${bucket.value}/${folder.key}`;
            const result = await window.mc.command(['du', target]);
            if (result.status === 'success') {
                 // result.data might be number or { size: number, ... }
                 const size = typeof result.data === 'number' ? result.data : (result.data?.size || 0);
                 folder.size = size;
            }
        } catch (e) {
            console.warn('Failed to fetch size for', folder.key);
        } finally {
            folder.isLoadingSize = false;
        }
    }
}

const enterFolder = (record: MinioObject) => {
    // Append folder name to current prefix
    const newPrefix = currentPrefix.value 
        ? `${currentPrefix.value}/${record.name}`
        : record.name;
    
    router.push({
        name: 'ObjectBrowser',
        params: {
            alias: alias.value,
            bucket: bucket.value,
            prefix: newPrefix.split('/')
        }
    });
};

const goBack = () => {
    const parts = pathParts.value;
    if (parts.length === 0) {
        router.push({ name: 'AliasDetail', params: { alias: alias.value } });
    } else {
        parts.pop();
        router.push({
            name: 'ObjectBrowser',
            params: {
                alias: alias.value,
                bucket: bucket.value,
                prefix: parts
            }
        });
    }
};

const navigateToRoot = () => {
    router.push({
        name: 'ObjectBrowser',
        params: {
             alias: alias.value,
            bucket: bucket.value,
            prefix: [] // empty
        }
    });
};

const navigateTo = (index: number) => {
    const parts = pathParts.value.slice(0, index + 1);
    router.push({
         name: 'ObjectBrowser',
         params: {
             alias: alias.value,
             bucket: bucket.value,
             prefix: parts
         }
    });
}

const deleteObject = async (record: MinioObject) => {
    try {
        let target = `${alias.value}/${bucket.value}`;
        if (currentPrefix.value) target += `/${currentPrefix.value}`;
        target += `/${record.key}`;
        
        // Remove double slashes if any (except protocol)
        target = target.replace(/([^:])\/\//g, '$1/');

        const result = await window.mc.command(['rm', target]);
        if (result.status === 'success') {
            message.success('Deleted');
            fetchObjects();
        } else {
            message.error('Failed to delete');
        }
    } catch (e) {
        message.error('Error deleting');
    }
}

const openCreateFolderModal = () => {
    showCreateFolderModal.value = true;
    newFolderName.value = '';
}

const handleCreateFolder = async () => {
    if (!newFolderName.value) {
        message.warning(t('object.enterFolderName'));
        return;
    }
    
    // MinIO/S3 folders are just objects ending with /
    // However, mc doesn't support 'mkdir' directly on buckets in the same way as local fs
    // But we can simulate it by creating a 0-byte object with trailing slash or using touch if supported, 
    // or typically we just let users upload files to 'folders'. 
    // BUT, standard S3 console way is creating a 0-byte object with key ending in '/'
    
    // Using 'mc pipe' to create an empty object
    createFolderLoading.value = true;
    try {
        let target = `${alias.value}/${bucket.value}`;
        if (currentPrefix.value) target += `/${currentPrefix.value}`;
        
        let folderName = newFolderName.value;
        if (folderName.endsWith('/')) folderName = folderName.slice(0, -1);
        
        // Use .keep file to create the folder structure
        target += `/${folderName}/.keep`;
        
        // Remove double slashes
        target = target.replace(/([^:])\/\//g, '$1/');

        // Create a temp file and upload it as .keep
        const tempFilePath = await window.mc.createTempFile('');
        if (tempFilePath) {
             const result = await window.mc.command(['cp', tempFilePath, target]);
             if (result.status === 'success') {
                 message.success(t('object.folderCreated'));
                 showCreateFolderModal.value = false;
                 fetchObjects();
             } else {
                 message.error(t('dashboard.failed') + ': ' + result.message);
             }
        } else {
             message.error('Failed to create temp file');
        }

    } catch (e) {
        console.error(e);
        message.error(t('dashboard.error'));
    } finally {
        createFolderLoading.value = false;
    }
}

const handleUploadClick = async () => {
    try {
        const filePaths = await window.mc.openFileDialog();
        if (filePaths && filePaths.length > 0) {
            for (const path of filePaths) {
                await uploadFile(path);
            }
        }
    } catch (e) {
        console.error(e);
    }
}

const uploadFile = async (localPath: string) => {
    const loadingMsg = message.loading(t('common.loading'), 0);
    try {
        let target = `${alias.value}/${bucket.value}`;
        if (currentPrefix.value) target += `/${currentPrefix.value}`;
        // mc cp <local> <target>
        const result = await window.mc.command(['cp', localPath, target]);
        loadingMsg();
        if (result.status === 'success') {
            message.success(t('object.uploaded'));
            fetchObjects();
        } else {
            message.error(`${t('object.uploadFailed')}: ${result.message}`);
        }
    } catch (e) {
        loadingMsg();
        message.error(t('dashboard.error'));
    }
}

const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

watch(() => route.params, () => {
    fetchObjects();
});

onMounted(() => {
    fetchObjects();
});
</script>

<style scoped>
.object-header :deep(.ant-page-header-heading-title) {
    color: var(--text-color);
}
.object-header :deep(.ant-page-header-heading-sub-title) {
    color: var(--text-secondary);
}
.folder-link {
    color: #0A84FF;
    font-weight: 500;
}
.file-item {
    color: var(--text-color);
}
</style>
