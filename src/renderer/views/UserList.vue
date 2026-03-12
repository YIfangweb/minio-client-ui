<template>
  <div class="user-list-container">
    <div class="header-actions">
      <h2 class="page-title">{{ $t('user.title') }}</h2>
      <div>
         <a-button type="primary" @click="showAddModal">
            <template #icon><user-add-outlined /></template>
            {{ $t('user.create') }}
         </a-button>
         <a-button @click="fetchUsers" style="margin-left: 8px">{{ $t('user.refresh') }}</a-button>
      </div>
    </div>

    <a-alert 
        v-if="error"
        type="warning" 
        show-icon
        :message="$t('dashboard.error')"
        description="Unable to list users. This feature requires admin privileges on the MinIO server."
        style="margin-bottom: 16px"
    />

    <a-table :columns="columns" :data-source="users" :loading="loading" row-key="accessKey" :pagination="false">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'accessKey'">
            <div class="user-name">
                <user-outlined style="margin-right: 8px; color: #555;" />
                {{ record.accessKey }}
            </div>
        </template>
        <template v-else-if="column.key === 'userStatus'">
           <a-tag :color="record.userStatus === 'enabled' ? 'success' : 'error'">
             {{ record.userStatus.toUpperCase() }}
           </a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space>
             <a-popconfirm 
                v-if="record.userStatus === 'enabled'"
                :title="$t('user.disableConfirm')" 
                @confirm="toggleUserStatus(record, 'disable')"
             >
                <a-button type="link" size="small" style="color: #faad14">{{ $t('user.disable') }}</a-button>
             </a-popconfirm>
             <a-popconfirm 
                v-else
                :title="$t('user.enableConfirm')" 
                @confirm="toggleUserStatus(record, 'enable')"
             >
                <a-button type="link" size="small" style="color: #52c41a">{{ $t('user.enable') }}</a-button>
             </a-popconfirm>

            <a-popconfirm :title="$t('user.deleteConfirm')" @confirm="deleteUser(record)">
              <a-button type="link" danger size="small">{{ $t('user.delete') }}</a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>

    <a-modal v-model:open="visible" :title="$t('user.create')" @ok="handleOk" :confirmLoading="confirmLoading">
      <a-form layout="vertical">
        <a-form-item :label="$t('user.accessKey')" required>
          <a-input v-model:value="newUser.accessKey" placeholder="e.g. newuser" />
        </a-form-item>
        <a-form-item :label="$t('user.secretKey')" required>
          <a-input-password v-model:value="newUser.secretKey" :placeholder="$t('user.secretPlaceholder')" />
        </a-form-item>
        <a-form-item :label="$t('user.policy')">
             <a-select v-model:value="newUser.policy" :placeholder="$t('user.policySelect')">
                 <a-select-option value="readonly">{{ $t('user.readOnly') }}</a-select-option>
                 <a-select-option value="readwrite">{{ $t('user.readWrite') }}</a-select-option>
                 <a-select-option value="diagnostics">{{ $t('user.diagnostics') }}</a-select-option>
                 <a-select-option value="consoleAdmin">{{ $t('user.consoleAdmin') }}</a-select-option>
             </a-select>
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, reactive, computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { message } from 'ant-design-vue';
import { UserOutlined, UserAddOutlined } from '@ant-design/icons-vue';

const route = useRoute();
const { t } = useI18n();
// If used directly via route
const alias = computed(() => route.params.alias as string);

// Or props if passed from parent
const props = defineProps<{ alias?: string }>();
const currentAlias = computed(() => props.alias || alias.value);


interface User {
  accessKey: string;
  userStatus: 'enabled' | 'disabled';
  policyName?: string;
}

const loading = ref(false);
const users = ref<User[]>([]);
const error = ref(false);
const visible = ref(false);
const confirmLoading = ref(false);

const newUser = reactive({
    accessKey: '',
    secretKey: '',
    policy: 'readwrite'
});

const columns = computed(() => [
  {
    title: t('user.accessKey'),
    dataIndex: 'accessKey',
    key: 'accessKey',
  },
  {
    title: t('user.status'),
    dataIndex: 'userStatus',
    key: 'userStatus',
  },
  {
    title: t('user.action'),
    key: 'action',
    width: 200
  },
]);

const fetchUsers = async () => {
  if (!currentAlias.value) return;
  
  loading.value = true;
  error.value = false;
  try {
    // mc admin user list <alias> --json
    const result = await window.mc.command(['admin', 'user', 'list', currentAlias.value]);
    
    if (result.status === 'success') {
      const data = Array.isArray(result.data) ? result.data : (result.data ? [result.data] : []);
      // Fetch detailed info for each user to get policy (since list command doesn't return it)
      // Use Promise.all with some concurrency limit if needed, but for now simple all is fine
      const detailedUsers = await Promise.all(data.map(async (item: any) => {
          // Try multiple fields for policy as it can vary by mc version and output format
          // user_info.json shows: "policyName": "consoleAdmin" (sometimes) or "userPolicy": "..."
          // user_list.json usually just shows basic info
          let policyName = item.policyName || item.policy || item.userPolicy || (Array.isArray(item.policies) ? item.policies.join(', ') : '') || '';
          
          if (!policyName) {
              try {
                  const infoResult = await window.mc.command(['admin', 'user', 'info', currentAlias.value, item.accessKey]);
                  if (infoResult.status === 'success') {
                      const info = infoResult.data;
                      policyName = info.policyName || info.policy || info.userPolicy || (Array.isArray(info.policies) ? info.policies.join(', ') : '') || 'N/A';
                  }
              } catch (e) {
                  console.warn('Failed to fetch user info for', item.accessKey);
              }
          }
          
          return {
            accessKey: item.accessKey,
            userStatus: item.userStatus,
            policyName: policyName || 'N/A'
          };
      }));
      
      users.value = detailedUsers;
    } else {
       // Check if error message indicates permission denied
       console.error('Fetch users error:', result.message);
       error.value = true;
       users.value = [];
    }
  } catch (e) {
    console.error(e);
    error.value = true;
  } finally {
    loading.value = false;
  }
};

const showAddModal = () => {
    visible.value = true;
    newUser.accessKey = '';
    newUser.secretKey = '';
    newUser.policy = 'readwrite';
};

const handleOk = async () => {
    if (!newUser.accessKey || !newUser.secretKey) {
        message.warning(t('dashboard.fillFields'));
        return;
    }
    
    if (newUser.secretKey.length < 8) {
        message.warning(t('user.secretPlaceholder'));
        return;
    }

    confirmLoading.value = true;
    try {
        // mc admin user add <alias> <accessKey> <secretKey>
        const result = await window.mc.command(['admin', 'user', 'add', currentAlias.value, newUser.accessKey, newUser.secretKey]);
        
        if (result.status === 'success') {
             // Set policy if needed
             // mc admin policy set <alias> <policy> user=<accessKey>
             if (newUser.policy) {
                 await window.mc.command(['admin', 'policy', 'set', currentAlias.value, newUser.policy, `user=${newUser.accessKey}`]);
             }
            
            message.success(t('user.created'));
            visible.value = false;
            fetchUsers();
        } else {
             message.error(t('dashboard.failed') + ': ' + result.message);
        }
    } catch(e) {
        message.error(t('dashboard.error'));
    } finally {
        confirmLoading.value = false;
    }
}

const toggleUserStatus = async (record: User, action: 'enable' | 'disable') => {
    try {
        // mc admin user enable/disable <alias> <accessKey>
        const result = await window.mc.command(['admin', 'user', action, currentAlias.value, record.accessKey]);
        if (result.status === 'success') {
            message.success(t('user.statusChanged'));
            fetchUsers();
        } else {
            message.error(`${t('dashboard.failed')}: ${result.message}`);
        }
    } catch (e) {
        message.error(t('dashboard.error'));
    }
}

const deleteUser = async (record: User) => {
    try {
        // mc admin user remove <alias> <accessKey>
        const result = await window.mc.command(['admin', 'user', 'remove', currentAlias.value, record.accessKey]);
         if (result.status === 'success') {
            message.success(t('user.removed'));
            fetchUsers();
        } else {
             message.error(t('dashboard.failed') + ': ' + result.message);
        }
    } catch (e) {
        message.error(t('dashboard.error'));
    }
}

onMounted(() => {
    fetchUsers();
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
.user-name {
    font-weight: 500;
    display: flex;
    align-items: center;
}
</style>
