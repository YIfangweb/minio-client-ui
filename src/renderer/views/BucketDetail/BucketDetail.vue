<template>
  <div class="bucket-detail-container">
    <div class="header-actions">
      <div class="title-group">
        <a-button type="text" shape="circle" @click="router.back()">
          <arrow-left-outlined />
        </a-button>
        <h2 class="page-title">{{ bucket }}</h2>
      </div>
    </div>

    <a-tabs v-model:activeKey="activeTab" class="detail-tabs">
      <a-tab-pane key="policy" :tab="$t('bucket.detail.tabs.policy')">
        <bucket-policy :alias="alias" :bucket="bucket" />
      </a-tab-pane>
      <a-tab-pane key="lifecycle" :tab="$t('bucket.detail.tabs.lifecycle')">
        <bucket-lifecycle :alias="alias" :bucket="bucket" />
      </a-tab-pane>
      <a-tab-pane key="versioning" :tab="$t('bucket.detail.tabs.versioning')">
        <bucket-versioning :alias="alias" :bucket="bucket" />
      </a-tab-pane>
      <a-tab-pane key="settings" :tab="$t('bucket.detail.tabs.settings')">
        <bucket-settings :alias="alias" :bucket="bucket" />
      </a-tab-pane>
    </a-tabs>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeftOutlined } from '@ant-design/icons-vue';
import BucketPolicy from './components/BucketPolicy.vue';
import BucketLifecycle from './components/BucketLifecycle.vue';
import BucketVersioning from './components/BucketVersioning.vue';
import BucketSettings from './components/BucketSettings.vue';

const route = useRoute();
const router = useRouter();

const alias = computed(() => route.params.alias as string);
const bucket = computed(() => route.params.bucket as string);
const activeTab = ref('policy');
</script>

<style scoped>
.bucket-detail-container {
  padding: 20px;
}

.header-actions {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
}

.title-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  margin: 0;
  color: var(--text-color);
}

.detail-tabs :deep(.ant-tabs-nav) {
  margin-bottom: 24px;
}

.detail-tabs :deep(.ant-tabs-tab) {
  color: var(--text-secondary);
}

.detail-tabs :deep(.ant-tabs-tab-active .ant-tabs-tab-btn) {
  color: var(--text-color);
  text-shadow: 0 0 0.25px currentColor;
}
</style>
