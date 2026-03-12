<template>
  <div class="bucket-versioning">
    <div class="section-card">
      <h3>{{ $t('bucket.detail.versioning.title') }}</h3>
      
      <div class="versioning-status">
        <div class="status-row">
          <span class="label">{{ $t('bucket.detail.versioning.status') }}:</span>
          <a-tag :color="isEnabled ? 'blue' : 'default'">
            {{ isEnabled ? $t('bucket.detail.versioning.enabled') : $t('bucket.detail.versioning.suspended') }}
          </a-tag>
        </div>
        
        <div class="action-row">
          <a-switch 
            v-model:checked="isEnabled" 
            :loading="loading"
            @change="handleToggle"
            :checked-children="$t('bucket.detail.versioning.enabled')"
            :un-checked-children="$t('bucket.detail.versioning.suspended')"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted } from 'vue';
import { message } from 'ant-design-vue';
import { useI18n } from 'vue-i18n';

const props = defineProps<{
  alias: string;
  bucket: string;
}>();

const { t } = useI18n();
const loading = ref(false);
const isEnabled = ref(false);

const fetchStatus = async () => {
  loading.value = true;
  try {
    // mc version info <alias>/<bucket> --json
    const target = `${props.alias}/${props.bucket}`;
    const result = await window.mc.command(['version', 'info', target, '--json']);
    
    if (result.status === 'success') {
      // Output: {"Op":"info","status":"success","url":"book/book","versioning":{"status":"Suspended","MFADelete":""}}
      // Note: status in versioning object is capitalized: "Suspended" or "Enabled"
      const status = result.data?.versioning?.status;
      isEnabled.value = status === 'Enabled';
    }
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
};

const handleToggle = async (checked: boolean) => {
  loading.value = true;
  try {
    const action = checked ? 'enable' : 'suspend';
    const target = `${props.alias}/${props.bucket}`;
    const result = await window.mc.command(['version', action, target]);
    
    if (result.status === 'success') {
      message.success(t('bucket.detail.versioning.success'));
      isEnabled.value = checked;
    } else {
      message.error(t('dashboard.failed') + ': ' + result.message);
      isEnabled.value = !checked; // revert
    }
  } catch (e) {
    message.error(t('dashboard.error'));
    isEnabled.value = !checked;
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  fetchStatus();
});
</script>

<style scoped>
.section-card {
  background: var(--card-bg);
  padding: 24px;
  border-radius: 12px;
  border: 1px solid var(--border-color);
}

h3 {
  margin-top: 0;
  margin-bottom: 24px;
  color: var(--text-color);
}

.versioning-status {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.status-row, .action-row {
  display: flex;
  align-items: center;
}

.label {
  color: var(--text-secondary);
  margin-right: 12px;
  min-width: 100px;
}
</style>
