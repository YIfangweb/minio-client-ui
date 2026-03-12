<template>
  <div class="bucket-settings">
    <div class="section-card">
      <h3>{{ $t('bucket.detail.settings.quota') }}</h3>
      <div class="setting-row">
        <a-input v-model:value="quotaSize" :placeholder="$t('bucket.detail.settings.quotaSize')" style="width: 250px" />
        <a-button type="primary" @click="setQuota" :loading="quotaLoading">{{ $t('bucket.detail.settings.setQuota') }}</a-button>
        <a-button @click="clearQuota">{{ $t('bucket.detail.settings.clearQuota') }}</a-button>
      </div>
    </div>

    <div class="section-card" style="margin-top: 24px">
      <h3>{{ $t('bucket.detail.settings.tags') }}</h3>
      <div class="tags-container">
        <div v-for="(tag, index) in tags" :key="index" class="tag-row">
          <a-input v-model:value="tag.key" :placeholder="$t('bucket.detail.settings.key')" style="width: 150px" />
          <span class="separator">=</span>
          <a-input v-model:value="tag.value" :placeholder="$t('bucket.detail.settings.value')" style="width: 150px" />
          <a-button type="text" danger @click="removeTag(index)">
            <delete-outlined />
          </a-button>
        </div>
        
        <div class="tags-actions">
          <a-button type="dashed" @click="addTag">
            <plus-outlined /> {{ $t('bucket.detail.settings.addTag') }}
          </a-button>
          <a-button type="primary" @click="saveTags" :loading="tagsLoading">
            {{ $t('bucket.detail.settings.saveTags') }}
          </a-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, reactive } from 'vue';
import { message } from 'ant-design-vue';
import { useI18n } from 'vue-i18n';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons-vue';

const props = defineProps<{
  alias: string;
  bucket: string;
}>();

const { t } = useI18n();
const quotaSize = ref('');
const quotaLoading = ref(false);
const tagsLoading = ref(false);
const tags = ref<{key: string, value: string}[]>([]);

const setQuota = async () => {
  if (!quotaSize.value) return;
  quotaLoading.value = true;
  try {
    // mc quota set <alias>/<bucket> --size SIZE
    const target = `${props.alias}/${props.bucket}`;
    const result = await window.mc.command(['quota', 'set', target, '--size', quotaSize.value]);
    
    if (result.status === 'success') {
      message.success(t('bucket.detail.settings.quotaSuccess'));
    } else {
      message.error(t('dashboard.failed') + ': ' + result.message);
    }
  } catch (e) {
    message.error(t('dashboard.error'));
  } finally {
    quotaLoading.value = false;
  }
};

const clearQuota = async () => {
  try {
    const target = `${props.alias}/${props.bucket}`;
    await window.mc.command(['quota', 'clear', target]);
    message.success(t('bucket.detail.settings.quotaSuccess'));
    quotaSize.value = '';
  } catch (e) {
    message.error(t('dashboard.error'));
  }
};

const fetchTags = async () => {
  try {
    // mc tag list <alias>/<bucket> --json
    const target = `${props.alias}/${props.bucket}`;
    const result = await window.mc.command(['tag', 'list', target, '--json']);
    
    if (result.status === 'success') {
      // Output: {"status":"success", "tags": {"k":"v",...}} 
      // OR Error: {"status":"error", "error": {"message": "No tags found..."}}
      const tagData = result.data?.tags || {};
      tags.value = Object.entries(tagData).map(([k, v]) => ({
        key: k,
        value: v as string
      }));
    } else {
       // Likely "No tags found", clear tags
       tags.value = [];
    }
  } catch (e) {
    tags.value = [];
  }
};

const addTag = () => {
  tags.value.push({ key: '', value: '' });
};

const removeTag = (index: number) => {
  tags.value.splice(index, 1);
};

const saveTags = async () => {
  tagsLoading.value = true;
  try {
    // mc tag set <alias>/<bucket> "k1=v1" "k2=v2"
    const target = `${props.alias}/${props.bucket}`;
    
    if (tags.value.length === 0) {
        // Clear tags
        await window.mc.command(['tag', 'remove', target]);
        message.success(t('bucket.detail.settings.tagsSuccess'));
        return;
    }

    const tagArgs = tags.value
        .filter(t => t.key && t.value)
        .map(t => `${t.key}=${t.value}`);
    
    if (tagArgs.length === 0) return;

    const result = await window.mc.command(['tag', 'set', target, ...tagArgs]);
    
    if (result.status === 'success') {
      message.success(t('bucket.detail.settings.tagsSuccess'));
    } else {
      message.error(t('dashboard.failed') + ': ' + result.message);
    }
  } catch (e) {
    message.error(t('dashboard.error'));
  } finally {
    tagsLoading.value = false;
  }
};

onMounted(() => {
  // fetchQuota? mc quota info? not easily available in json sometimes
  fetchTags();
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

.setting-row {
  display: flex;
  gap: 12px;
  align-items: center;
}

.tags-container {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tag-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.separator {
  color: var(--text-secondary);
}

.tags-actions {
  margin-top: 12px;
  display: flex;
  gap: 12px;
}
</style>
