<template>
  <div class="bucket-lifecycle">
    <div class="section-card">
      <div class="header">
        <h3>{{ $t('bucket.detail.lifecycle.title') }}</h3>
        <a-button type="primary" @click="showAddModal">
          {{ $t('bucket.detail.lifecycle.add') }}
        </a-button>
      </div>

      <a-table :columns="columns" :data-source="rules" :loading="loading" :pagination="false">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'action'">
            <a-popconfirm :title="$t('bucket.detail.lifecycle.deleteConfirm')" @confirm="deleteRule(record)">
              <a-button type="link" danger>{{ $t('bucket.detail.lifecycle.delete') }}</a-button>
            </a-popconfirm>
          </template>
        </template>
      </a-table>
    </div>

    <a-modal v-model:open="visible" :title="$t('bucket.detail.lifecycle.add')" @ok="handleOk" :confirmLoading="confirmLoading">
      <a-form layout="vertical">
        <a-form-item :label="$t('bucket.detail.lifecycle.expiryDays')" required>
          <a-input-number v-model:value="newRule.days" :min="1" style="width: 100%" />
        </a-form-item>
        <a-form-item :label="$t('bucket.detail.lifecycle.prefix')">
          <a-input v-model:value="newRule.prefix" placeholder="e.g. logs/" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, reactive, computed } from 'vue';
import { message } from 'ant-design-vue';
import { useI18n } from 'vue-i18n';

const props = defineProps<{
  alias: string;
  bucket: string;
}>();

const { t } = useI18n();
const loading = ref(false);
const rules = ref<any[]>([]);
const visible = ref(false);
const confirmLoading = ref(false);

const newRule = reactive({
  days: 30,
  prefix: ''
});

const columns = computed(() => [
  { title: t('bucket.detail.lifecycle.id'), dataIndex: 'id', key: 'id' },
  { title: t('bucket.detail.lifecycle.prefix'), dataIndex: 'prefix', key: 'prefix' },
  { title: t('bucket.detail.lifecycle.expiryDays'), dataIndex: 'days', key: 'days' },
  { title: t('bucket.detail.lifecycle.status'), dataIndex: 'status', key: 'status' },
  { title: t('bucket.action'), key: 'action' }
]);

const fetchRules = async () => {
  loading.value = true;
  try {
    // mc ilm ls <alias>/<bucket> --json
    const target = `${props.alias}/${props.bucket}`;
    const result = await window.mc.command(['ilm', 'ls', target, '--json']);
    
    if (result.status === 'success') {
      const data = Array.isArray(result.data) ? result.data : (result.data ? [result.data] : []);
      rules.value = data.map((item: any) => ({
        id: item.ID || item.RuleID,
        prefix: item.Filter?.Prefix || item.Prefix || '*',
        days: item.Expiration?.Days || 'N/A',
        status: item.Status
      }));
    } else {
        // Error output: {"status":"error", ...} usually means no rules or not supported
        rules.value = [];
    }
  } catch (e) {
    rules.value = [];
  } finally {
    loading.value = false;
  }
};

const showAddModal = () => {
  visible.value = true;
  newRule.days = 30;
  newRule.prefix = '';
};

const handleOk = async () => {
  confirmLoading.value = true;
  try {
    // mc ilm add <alias>/<bucket> --expiry-days N [--prefix P]
    const target = `${props.alias}/${props.bucket}`;
    const args = ['ilm', 'add', target, '--expiry-days', newRule.days.toString()];
    if (newRule.prefix) {
      args.push('--prefix', newRule.prefix);
    }
    
    const result = await window.mc.command(args);
    if (result.status === 'success') {
      message.success(t('bucket.detail.lifecycle.success'));
      visible.value = false;
      fetchRules();
    } else {
      message.error(t('dashboard.failed') + ': ' + result.message);
    }
  } catch (e) {
    message.error(t('dashboard.error'));
  } finally {
    confirmLoading.value = false;
  }
};

const deleteRule = async (record: any) => {
  try {
    // mc ilm rm <alias>/<bucket> --id ID
    const target = `${props.alias}/${props.bucket}`;
    const result = await window.mc.command(['ilm', 'rm', target, '--id', record.id]);
    
    if (result.status === 'success') {
      message.success(t('bucket.detail.lifecycle.deleted'));
      fetchRules();
    } else {
      message.error(t('dashboard.failed') + ': ' + result.message);
    }
  } catch (e) {
    message.error(t('dashboard.error'));
  }
};

onMounted(() => {
  fetchRules();
});
</script>

<style scoped>
.section-card {
  background: var(--card-bg);
  padding: 24px;
  border-radius: 12px;
  border: 1px solid var(--border-color);
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

h3 {
  margin: 0;
  color: var(--text-color);
}
</style>
