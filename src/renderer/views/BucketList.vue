<template>
  <div>
    <div class="header-actions">
       <h2 class="page-title">{{ $t('bucket.title') }}</h2>
       <div>
        <a-button type="primary" @click="showAddModal">{{ $t('bucket.create') }}</a-button>
        <a-button @click="fetchBuckets" style="margin-left: 8px">{{ $t('bucket.refresh') }}</a-button>
       </div>
    </div>

    <a-table :columns="columns" :data-source="buckets" :loading="loading" row-key="key" :pagination="false">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'key'">
           <div class="bucket-name">
             <hdd-outlined style="margin-right: 8px; color: inherit;" />
             <a @click="viewObjects(record)" style="color: inherit">{{ record.key }}</a>
           </div>
        </template>
        <template v-else-if="column.key === 'size'">
            <span v-if="record.size === -1">
                <loading-outlined />
            </span>
            <span v-else>
                {{ formatSize(record.size) }}
            </span>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space>
             <a-button type="link" @click="viewBucketDetail(record)" style="color: var(--text-color)">
                <setting-outlined /> {{ $t('bucket.manage') }}
             </a-button>
             <a-button type="link" @click="viewObjects(record)" style="color: var(--text-color)">{{ $t('bucket.browse') }}</a-button>
            <a-popconfirm :title="$t('bucket.deleteConfirm')" @confirm="deleteBucket(record)">
              <a-button type="link" danger>{{ $t('bucket.delete') }}</a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>

    <a-modal v-model:open="visible" :title="$t('bucket.create')" @ok="handleOk" :confirmLoading="confirmLoading">
        <a-form layout="vertical">
            <a-form-item :label="$t('bucket.name')" required>
                <a-input v-model:value="newBucketName" :placeholder="$t('bucket.enterName')" />
            </a-form-item>
        </a-form>
    </a-modal>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { message } from 'ant-design-vue';
import { HddOutlined, LoadingOutlined, SettingOutlined } from '@ant-design/icons-vue';
import dayjs from 'dayjs';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
// Use alias from route params (provided by parent route /alias/:alias)
const alias = computed(() => route.params.alias as string);

interface Bucket {
  key: string;
  lastModified: string;
  size: number;
  type: string;
}

const loading = ref(false);
const buckets = ref<Bucket[]>([]);
const visible = ref(false);
const confirmLoading = ref(false);
const newBucketName = ref('');

const columns = computed(() => [
  {
    title: t('bucket.name'),
    dataIndex: 'key',
    key: 'key',
  },
  {
    title: t('bucket.size'),
    dataIndex: 'size',
    key: 'size',
  },
  {
    title: t('bucket.lastModified'),
    dataIndex: 'lastModified',
    key: 'lastModified',
  },
  {
    title: t('bucket.action'),
    key: 'action',
    width: 150
  },
]);

const formatSize = (bytes: number) => {
    if (bytes === undefined || bytes === null || bytes < 0) return '--';
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

const formatDate = (date: string) => {
    if (!date) return '--';
    return dayjs(date).format('YYYY-MM-DD HH:mm:ss');
}

const fetchBuckets = async () => {
  loading.value = true;
  try {
    // mc ls <alias> --json
    const result = await window.mc.ls(alias.value);
    if (result.status === 'success') {
      const data = Array.isArray(result.data) ? result.data : (result.data ? [result.data] : []);
      // mc ls json output:
      // { "status": "success", "type": "folder", "lastModified": "...", "size": 0, "key": "bucketname/", "url": "..." }
      
      // Map basic info first
      buckets.value = data.map((item: any) => ({
        key: item.key.replace(/\/$/, ''), // remove trailing slash
        lastModified: formatDate(item.lastModified),
        size: -1, // -1 indicates loading/unknown
        type: item.type
      }));
      
      // Fetch sizes in background (optional, can be slow)
      // Or we can add a button to calculate size
      // For now, let's try to fetch size for each bucket asynchronously
      fetchBucketSizes(buckets.value);
      
    } else {
      message.error(t('dashboard.failed') + ': ' + result.message);
    }
  } catch (e) {
    message.error(t('dashboard.error'));
  } finally {
    loading.value = false;
  }
};

const fetchBucketSizes = async (currentBuckets: Bucket[]) => {
    for (const bucket of currentBuckets) {
        try {
            // mc du <alias>/<bucket> --json
            const target = `${alias.value}/${bucket.key}`;
            const result = await window.mc.command(['du', target]);
            if (result.status === 'success') {
                // du output: {"status": "success", "size": 123456, ...}
                // sometimes it returns just the size number in data or complex object
                const size = typeof result.data === 'number' ? result.data : (result.data.size || 0);
                
                // Update bucket size in list
                const index = buckets.value.findIndex(b => b.key === bucket.key);
                if (index !== -1) {
                    buckets.value[index].size = size;
                }
            }
        } catch (e) {
            console.warn(`Failed to get size for ${bucket.key}`, e);
        }
    }
}

const showAddModal = () => {
    visible.value = true;
    newBucketName.value = '';
};

const handleOk = async () => {
    if (!newBucketName.value) {
        message.warning(t('bucket.enterName'));
        return;
    }
    confirmLoading.value = true;
    try {
        // mc mb <alias>/<bucket>
        const target = `${alias.value}/${newBucketName.value}`;
        const result = await window.mc.command(['mb', target]);
        if (result.status === 'success') {
            message.success(t('bucket.created'));
            visible.value = false;
            fetchBuckets();
        } else {
             message.error(t('dashboard.failed') + ': ' + result.message);
        }
    } catch(e) {
        message.error(t('dashboard.error'));
    } finally {
        confirmLoading.value = false;
    }
}

const deleteBucket = async (record: Bucket) => {
    try {
        // mc rb <alias>/<bucket>
        const target = `${alias.value}/${record.key}`;
        const result = await window.mc.command(['rb', target]);
         if (result.status === 'success') {
            message.success(t('bucket.removed'));
            fetchBuckets();
        } else {
             message.error(t('dashboard.failed') + ': ' + result.message);
        }
    } catch (e) {
        message.error(t('dashboard.error'));
    }
}

const viewBucketDetail = (record: Bucket) => {
    router.push({
        name: 'BucketDetail',
        params: {
            alias: alias.value,
            bucket: record.key
        }
    });
}

const viewObjects = (record: Bucket) => {
    router.push({
        name: 'ObjectBrowser', // Updated route name if needed, but current ObjectBrowser expects this
        params: {
            alias: alias.value,
            bucket: record.key,
            prefix: []
        }
    });
}

onMounted(() => {
  if (alias.value) {
      fetchBuckets();
  }
});
</script>

<style scoped>
.header-actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24px;
}
.page-title {
    font-size: 24px;
    font-weight: 600;
    margin: 0;
    color: var(--text-color);
}
.bucket-name {
    font-weight: 500;
    display: flex;
    align-items: center;
}
</style>
