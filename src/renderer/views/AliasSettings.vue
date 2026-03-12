<template>
  <div class="settings-container">
    <div class="header-actions">
      <h2 class="page-title">{{ $t('settings.title') }}</h2>
    </div>

    <div class="section">
        <h3>{{ $t('settings.details') }}</h3>
        <a-form :model="formState" layout="vertical" @finish="handleSave">
            <a-form-item :label="$t('dashboard.aliasName')" required>
                <a-input v-model:value="formState.alias" disabled />
                <div class="form-tip">{{ $t('settings.tip') }}</div>
            </a-form-item>
            <a-form-item :label="$t('dashboard.endpointUrl')" required>
                <a-input v-model:value="formState.url" :placeholder="$t('dashboard.urlPlaceholder')" />
            </a-form-item>
            <a-form-item :label="$t('dashboard.accessKey')" required>
                <a-input v-model:value="formState.accessKey" />
            </a-form-item>
            <a-form-item :label="$t('dashboard.secretKey')" required>
                <a-input-password v-model:value="formState.secretKey" />
            </a-form-item>
            <a-form-item>
                <a-button type="primary" html-type="submit" :loading="saving">{{ $t('settings.save') }}</a-button>
            </a-form-item>
        </a-form>
    </div>

    <a-divider style="border-color: rgba(255,255,255,0.1)" />

    <div class="section">
        <h3>{{ $t('settings.serverInfo') }}</h3>
        <div v-if="serverInfo" class="info-grid">
            <div class="info-item">
                <div class="label">{{ $t('dashboard.platform') }}</div>
                <div class="value">{{ serverInfo.platform || $t('dashboard.unknown') }}</div>
            </div>
            <div class="info-item">
                <div class="label">{{ $t('dashboard.version') }}</div>
                <div class="value">{{ serverInfo.version || $t('dashboard.unknown') }}</div>
            </div>
            <div class="info-item">
                <div class="label">{{ $t('dashboard.runtime') }}</div>
                <div class="value">{{ serverInfo.runtime || $t('dashboard.unknown') }}</div>
            </div>
             <div class="info-item">
                <div class="label">{{ $t('dashboard.uptime') }}</div>
                <div class="value">{{ serverInfo.uptime || $t('dashboard.unknown') }}</div>
            </div>
        </div>
        <div v-else-if="loadingInfo">
            <a-skeleton active />
        </div>
        <div v-else>
            <a-alert :message="$t('dashboard.error')" type="warning" show-icon />
        </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import dayjs from 'dayjs';
import { ref, onMounted, reactive, computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { message } from 'ant-design-vue';

const route = useRoute();
const { t } = useI18n();
const props = defineProps<{ alias?: string }>();
const currentAlias = computed(() => props.alias || (route.params.alias as string));

const formState = reactive({
    alias: '',
    url: '',
    accessKey: '',
    secretKey: ''
});

const saving = ref(false);
const loadingInfo = ref(false);
const serverInfo = ref<any>(null);

const formatDate = (date: string) => {
    if (!date || date === 'Unknown') return 'Unknown';
    return dayjs(date).format('YYYY-MM-DD HH:mm:ss');
}

const fetchConfig = async () => {
    try {
        const result = await window.mc.listAliases();
        if (result.status === 'success') {
            const data = Array.isArray(result.data) ? result.data : (result.data ? [result.data] : []);
            const target = data.find((a: any) => a.alias === currentAlias.value);
            if (target) {
                formState.alias = target.alias;
                formState.url = target.URL || target.url; // Handle case-sensitivity
                formState.accessKey = target.accessKey;
                formState.secretKey = target.secretKey || ''; 
            }
        }
    } catch (e) {
        console.error(e);
    }
}

const fetchServerInfo = async () => {
    if (!currentAlias.value) return;
    loadingInfo.value = true;
    try {
        const result = await window.mc.command(['admin', 'info', currentAlias.value]);
        if (result.status === 'success') {
             // Structure usually: { info: { service: { ... }, ... } }
             // or sometimes directly in data depending on mc version/wrapper parsing
             // Based on debugging: 
             // data.info.servers[0].version
             // data.info.servers[0].uptime
             // data.info.runtime_version
             
             const info = result.data.info || result.data;
             const server = (info.servers && info.servers.length > 0) ? info.servers[0] : {};
             const backend = info.backend || {};
             
             serverInfo.value = {
                 platform: backend.backendType || info.mode || 'Unknown',
                 version: formatDate(server.version || info.version),
                 runtime: info.runtime_version || server.runtime_version || 'Unknown',
                 uptime: formatUptime(server.uptime || info.uptime || 0)
             };
        } else {
             console.warn('Failed to get server info', result.message);
             serverInfo.value = null;
        }
    } catch (e) {
        console.error(e);
        serverInfo.value = null;
    } finally {
        loadingInfo.value = false;
    }
}

const formatUptime = (seconds: number) => {
    if (!seconds) return 'Unknown';
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    let res = '';
    if (days > 0) res += `${days}d `;
    if (hours > 0) res += `${hours}h `;
    res += `${minutes}m`;
    return res;
}

const handleSave = async () => {
    if (!formState.url || !formState.accessKey || !formState.secretKey) {
        message.warning(t('dashboard.fillFields'));
        return;
    }
    saving.value = true;
    try {
        // mc alias set <alias> <url> <accessKey> <secretKey>
        // This overwrites existing alias
        const result = await window.mc.command([
            'alias', 'set', formState.alias, formState.url, formState.accessKey, formState.secretKey
        ]);
        
        if (result.status === 'success') {
            message.success(t('settings.saved'));
        } else {
            message.error(`${t('dashboard.failed')}: ${result.message}`);
        }
    } catch (e) {
        message.error(t('dashboard.error'));
    } finally {
        saving.value = false;
    }
}

watch(currentAlias, () => {
    fetchConfig();
    fetchServerInfo();
}, { immediate: true });

onMounted(() => {
    // Initial fetch triggered by watch immediate
});
</script>

<style scoped>
.settings-container {
    max-width: 800px;
}
.header-actions {
    margin-bottom: 24px;
}
.page-title {
    font-size: 24px;
    font-weight: 600;
    margin: 0;
    color: var(--text-color);
}
.section {
    margin-bottom: 32px;
}
.section h3 {
    font-size: 18px;
    font-weight: 500;
    margin-bottom: 16px;
    color: var(--text-color);
}
.form-tip {
    font-size: 12px;
    color: var(--text-secondary);
    margin-top: 4px;
}
.info-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 16px;
}
.info-item {
    background: var(--card-bg);
    padding: 16px;
    border-radius: 8px;
    border: 1px solid var(--border-color);
}
.info-item .label {
    font-size: 12px;
    color: var(--text-secondary);
    margin-bottom: 4px;
    text-transform: uppercase;
}
.info-item .value {
    font-size: 16px;
    font-weight: 500;
    color: var(--text-color);
}
</style>
