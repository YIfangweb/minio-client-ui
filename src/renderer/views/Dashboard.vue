<template>
  <div class="dashboard-container">
    <div class="header-actions">
      <h1 class="page-title">{{ $t('dashboard.title') }}</h1>
      <div class="header-right">
        <a-button type="text" class="theme-btn" @click="toggleTheme">
          {{ currentTheme === 'dark' ? $t('dashboard.themeLight') : $t('dashboard.themeDark') }}
        </a-button>
        <a-select 
          v-model:value="currentLocale" 
          @change="changeLocale" 
          class="lang-select"
          :bordered="false"
        >
          <a-select-option value="zh-CN">中文</a-select-option>
          <a-select-option value="en-US">English</a-select-option>
        </a-select>
        <a-tooltip :title="$t('dashboard.addConnection')">
          <a-button type="text" shape="circle" size="large" @click="showAddModal" class="add-btn">
              <plus-outlined />
          </a-button>
        </a-tooltip>
      </div>
    </div>

    <!-- User Aliases Section -->
    <div class="section">
      <div class="section-header">
        <h2>{{ $t('dashboard.myConnections') }}</h2>
        <span class="badge" v-if="userAliases.length">{{ userAliases.length }}</span>
      </div>
      
      <div class="grid-container" v-if="userAliases.length > 0">
        <connection-card 
          v-for="item in userAliases" 
          :key="item.key" 
          :alias="item.alias"
          :url="item.url"
          :access-key="item.accessKey"
          @click="enterAlias(item)"
          @delete="deleteAlias(item)"
        />
      </div>
      <div v-else class="empty-state">
        <inbox-outlined style="font-size: 48px; color: #555;" />
        <p>{{ $t('dashboard.noConnections') }}</p>
      </div>
    </div>

    <!-- System/Default Aliases Section (Collapsible) -->
    <div class="section">
      <div class="section-header clickable" @click="toggleSystemAliases">
        <h2>{{ $t('dashboard.systemDefaults') }}</h2>
        <span class="badge">{{ systemAliases.length }}</span>
        <right-outlined :rotate="showSystemAliases ? 90 : 0" style="margin-left: 8px; font-size: 12px; transition: all 0.3s;" />
      </div>
      
      <transition name="slide-fade">
        <div class="grid-container mini-grid" v-if="showSystemAliases && systemAliases.length > 0">
          <div 
            v-for="item in systemAliases" 
            :key="item.key" 
            class="system-card"
            @click="enterAlias(item)"
          >
             <div class="system-icon">
               <hdd-outlined />
             </div>
             <div class="system-content">
               <div class="system-title">{{ item.alias }}</div>
               <div class="system-url">{{ item.url }}</div>
             </div>
          </div>
        </div>
      </transition>
    </div>

    <app-footer />

    <!-- Add Modal -->
    <a-modal v-model:open="visible" :title="$t('dashboard.addConnection')" @ok="handleOk" :confirmLoading="confirmLoading" width="480px" class="macos-modal">
      <a-form :model="formState" layout="vertical">
        <a-form-item :label="$t('dashboard.aliasName')" required>
          <a-input v-model:value="formState.alias" :placeholder="$t('dashboard.aliasPlaceholder')" size="large" />
        </a-form-item>
        <a-form-item :label="$t('dashboard.endpointUrl')" required>
          <a-input v-model:value="formState.url" :placeholder="$t('dashboard.urlPlaceholder')" size="large" />
        </a-form-item>
        <a-form-item :label="$t('dashboard.accessKey')" required>
          <a-input v-model:value="formState.accessKey" size="large" />
        </a-form-item>
        <a-form-item :label="$t('dashboard.secretKey')" required>
          <a-input-password v-model:value="formState.secretKey" size="large" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, reactive, computed, inject } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { message } from 'ant-design-vue';
import { 
  PlusOutlined, 
  HddOutlined,
  InboxOutlined,
  RightOutlined
} from '@ant-design/icons-vue';
import ConnectionCard from '../components/ConnectionCard.vue';
import AppFooter from '../components/AppFooter.vue';

interface Alias {
  key: string;
  alias: string;
  url: string;
  accessKey: string;
  api: string;
  path: string;
}

const router = useRouter();
const { t, locale } = useI18n();
const { currentTheme, toggleTheme } = inject('theme') as any;
const loading = ref(false);
const allAliases = ref<Alias[]>([]);
const visible = ref(false);
const confirmLoading = ref(false);
const showSystemAliases = ref(false);
const currentLocale = ref(locale.value);

// Default mc aliases usually include: gcs, s3, play, local
const systemAliasNames = ['gcs', 's3', 'play', 'local', 'dl'];

const userAliases = computed(() => allAliases.value.filter(a => !systemAliasNames.includes(a.alias)));
const systemAliases = computed(() => allAliases.value.filter(a => systemAliasNames.includes(a.alias)));

const formState = reactive({
  alias: '',
  url: '',
  accessKey: '',
  secretKey: ''
});

const changeLocale = (val: string) => {
  locale.value = val;
  localStorage.setItem('language', val);
};

const fetchAliases = async () => {
  loading.value = true;
  try {
    const result = await window.mc.listAliases();
    if (result.status === 'success') {
      const data = Array.isArray(result.data) ? result.data : (result.data ? [result.data] : []);
      allAliases.value = data.map((item: any) => ({
        key: item.alias || item.url,
        alias: item.alias || 'Unknown',
        url: item.URL || item.url,
        accessKey: item.accessKey,
        api: item.api,
        path: item.path
      }));
    } else {
      message.error(t('dashboard.failed'));
    }
  } catch (e) {
    message.error(t('dashboard.error'));
  } finally {
    loading.value = false;
  }
};

const showAddModal = () => {
  visible.value = true;
  formState.alias = '';
  formState.url = '';
  formState.accessKey = '';
  formState.secretKey = '';
};

const handleOk = async () => {
  if (!formState.alias || !formState.url || !formState.accessKey || !formState.secretKey) {
    message.warning(t('dashboard.fillFields'));
    return;
  }
  confirmLoading.value = true;
  try {
    const result = await window.mc.command([
      'alias', 'set', formState.alias, formState.url, formState.accessKey, formState.secretKey
    ]);
    
    if (result.status === 'success') {
      message.success(t('dashboard.added'));
      visible.value = false;
      fetchAliases();
    } else {
      message.error(`${t('dashboard.failed')}: ${result.message}`);
    }
  } catch (e) {
    message.error(t('dashboard.error'));
  } finally {
    confirmLoading.value = false;
  }
};

const deleteAlias = async (record: Alias) => {
    try {
        const result = await window.mc.command(['alias', 'remove', record.alias]);
        if (result.status === 'success') {
            message.success(t('dashboard.removed'));
            fetchAliases();
        } else {
            message.error(`${t('dashboard.failed')}: ${result.message}`);
        }
    } catch(e) {
        message.error(t('dashboard.error'));
    }
}

const enterAlias = (record: Alias) => {
  router.push({ name: 'AliasDetail', params: { alias: record.alias } });
};

const toggleSystemAliases = () => {
    showSystemAliases.value = !showSystemAliases.value;
}

onMounted(() => {
  fetchAliases();
});
</script>

<style scoped>
.dashboard-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  min-height: 100%;
  display: flex;
  flex-direction: column;
}

.header-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 40px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
  height: 40px;
}

.theme-btn {
  font-size: 14px;
  color: var(--text-color);
  transition: all 0.3s;
  padding: 4px 12px;
  height: 32px;
  display: flex;
  align-items: center;
}
.theme-btn:hover {
  background: var(--hover-bg);
  border-radius: 6px;
}

.lang-select {
  width: 90px;
  color: var(--text-color);
}

.page-title {
  font-size: 32px;
  font-weight: 700;
  margin: 0;
  color: var(--text-color);
}

.section {
  margin-bottom: 40px;
}

.section-header {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
}

.section-header.clickable {
    cursor: pointer;
    user-select: none;
}

.section-header h2 {
  font-size: 20px;
  font-weight: 600;
  margin: 0;
  color: var(--text-color);
}

.badge {
  background: var(--hover-bg);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 12px;
  margin-left: 8px;
}

.grid-container {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 24px;
}

.mini-grid {
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
}

.add-btn {
    font-size: 20px;
    color: var(--text-color);
    transition: all 0.3s;
    display: flex;
    align-items: center;
    justify-content: center;
}
.add-btn:hover {
    background: var(--hover-bg);
    color: #0A84FF;
}

.system-card {
    background: var(--card-bg);
    border-radius: 12px;
    padding: 12px;
    display: flex;
    align-items: center;
    cursor: pointer;
    transition: all 0.2s;
    border: 1px solid var(--border-color);
}

.system-card:hover {
    background: var(--card-hover-bg);
    transform: translateY(-2px);
}

.system-icon {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    background: var(--hover-bg);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-right: 12px;
    color: var(--text-secondary);
}

.system-content {
    flex: 1;
    min-width: 0;
}

.system-title {
    font-size: 14px;
    font-weight: 500;
    color: var(--text-color);
}

.system-url {
    font-size: 11px;
    color: var(--text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
  background: var(--card-bg);
  border-radius: 16px;
  color: var(--text-secondary);
  border: 2px dashed var(--border-color);
}

.slide-fade-enter-active {
  transition: all 0.3s ease-out;
}

.slide-fade-leave-active {
  transition: all 0.3s cubic-bezier(1, 0.5, 0.8, 1);
}

.slide-fade-enter-from,
.slide-fade-leave-to {
  transform: translateY(-20px);
  opacity: 0;
}
</style>
