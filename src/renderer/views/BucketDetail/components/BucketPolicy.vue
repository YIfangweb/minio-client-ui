<template>
  <div class="bucket-policy">
    <div class="section-card">
      <h3>{{ $t('bucket.detail.policy.title') }}</h3>
      <div class="policy-control">
        <div class="current-status">
          <span class="label">{{ $t('bucket.detail.policy.current') }}:</span>
          <a-tag :color="getPolicyColor(currentPolicy)">{{ currentPolicy.toUpperCase() }}</a-tag>
        </div>
        
        <div class="set-policy">
          <span class="label">{{ $t('bucket.detail.policy.set') }}:</span>
          <a-select v-model:value="selectedPolicy" style="width: 200px" :loading="loading">
            <a-select-option value="private">{{ $t('bucket.detail.policy.types.private') }}</a-select-option>
            <a-select-option value="download">{{ $t('bucket.detail.policy.types.download') }}</a-select-option>
            <a-select-option value="upload">{{ $t('bucket.detail.policy.types.upload') }}</a-select-option>
            <a-select-option value="public">{{ $t('bucket.detail.policy.types.public') }}</a-select-option>
          </a-select>
          <a-button type="primary" @click="updatePolicy" :loading="updating" style="margin-left: 12px">
            {{ $t('settings.save') }}
          </a-button>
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
const updating = ref(false);
const currentPolicy = ref('private');
const selectedPolicy = ref('private');

const getPolicyColor = (policy: string) => {
  switch (policy) {
    case 'public': return 'red';
    case 'download': return 'orange';
    case 'upload': return 'blue';
    case 'private': return 'green';
    default: return 'default';
  }
};

const fetchPolicy = async () => {
  loading.value = true;
  try {
    // mc anonymous get <alias>/<bucket> --json
    const target = `${props.alias}/${props.bucket}`;
    const result = await window.mc.command(['anonymous', 'get', target, '--json']);
    
    if (result.status === 'success') {
      // Output: {"operation":"get","status":"success","bucket":"book/book","permission":"private"}
      // OR: {"operation":"get","status":"success","bucket":"book/book","type":"none"} (MinIO Client version dependent)
      // Sometimes it returns "permission": "private" for none.
      
      const permission = result.data?.permission || result.data?.type || 'private';
      
      if (permission === 'private' || permission === 'none') {
          currentPolicy.value = 'private';
          selectedPolicy.value = 'private';
      } else {
          currentPolicy.value = permission;
          selectedPolicy.value = permission;
      }
    } else {
       currentPolicy.value = 'private';
       selectedPolicy.value = 'private';
    }
  } catch (e) {
    console.error(e);
    currentPolicy.value = 'private';
    selectedPolicy.value = 'private';
  } finally {
    loading.value = false;
  }
};

const updatePolicy = async () => {
  updating.value = true;
  try {
    // mc anonymous set <policy> <alias>/<bucket>
    const target = `${props.alias}/${props.bucket}`;
    const result = await window.mc.command(['anonymous', 'set', selectedPolicy.value, target]);
    
    if (result.status === 'success') {
      message.success(t('bucket.detail.policy.success'));
      currentPolicy.value = selectedPolicy.value;
    } else {
      message.error(t('dashboard.failed') + ': ' + result.message);
    }
  } catch (e) {
    message.error(t('dashboard.error'));
  } finally {
    updating.value = false;
  }
};

onMounted(() => {
  fetchPolicy();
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

.policy-control {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.label {
  color: var(--text-secondary);
  margin-right: 12px;
  min-width: 80px;
  display: inline-block;
}
</style>
