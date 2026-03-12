<template>
  <div class="alias-layout">
    <div class="sidebar">
      <div class="sidebar-header">
        <a-button type="text" shape="circle" @click="router.push('/')">
          <arrow-left-outlined />
        </a-button>
        <div class="alias-name" :title="alias">{{ alias }}</div>
      </div>
      
      <div class="menu-list">
        <div 
          v-for="item in menuItems" 
          :key="item.key"
          class="menu-item"
          :class="{ active: currentView === item.key }"
          @click="currentView = item.key"
        >
          <component :is="item.icon" class="menu-icon" />
          <span>{{ $t(item.label) }}</span>
        </div>
      </div>
    </div>
    
    <div class="main-content">
      <component :is="currentComponent" :alias="alias" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { 
  ArrowLeftOutlined, 
  HddOutlined, 
  SettingOutlined,
  DashboardOutlined,
  UserOutlined
} from '@ant-design/icons-vue';
import BucketList from './BucketList.vue';
import UserList from './UserList.vue';
import AliasSettings from './AliasSettings.vue';

// Define BucketList as a component that accepts props if it's used directly
// But BucketList.vue uses useRoute() to get params. 
// We should probably pass alias as prop or let it use route params.
// In Vue 3 <script setup>, imports are automatically available.

const route = useRoute();
const router = useRouter();
const alias = computed(() => route.params.alias as string);

const currentView = ref('buckets');

const menuItems = [
  { key: 'buckets', label: 'bucket.title', icon: HddOutlined },
  { key: 'users', label: 'user.title', icon: UserOutlined },
  { key: 'settings', label: 'settings.title', icon: SettingOutlined },
];

const currentComponent = computed(() => {
  switch (currentView.value) {
    case 'buckets':
      return BucketList;
    case 'users':
      return UserList;
    case 'settings':
      return AliasSettings;
    default:
      // Placeholder for other views
      return { template: `<div style="padding: 40px; text-align: center; color: #888;">${currentView.value} view coming soon</div>` };
  }
});
</script>

<style scoped>
.alias-layout {
  display: flex;
  height: 100%;
  background: var(--card-bg);
  border-radius: 12px;
  box-shadow: 0 0 0 1px var(--border-color);
  overflow: hidden;
}

.sidebar {
  width: 240px;
  background: var(--bg-color);
  border-right: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  height: 60px;
  display: flex;
  align-items: center;
  padding: 0 16px;
  border-bottom: 1px solid var(--border-color);
}

.alias-name {
  margin-left: 12px;
  font-weight: 600;
  font-size: 16px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--text-color);
}

.menu-list {
  padding: 16px 12px;
  flex: 1;
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 10px 12px;
  border-radius: 8px;
  cursor: pointer;
  color: var(--text-secondary);
  margin-bottom: 4px;
  transition: all 0.2s;
  font-size: 14px;
  font-weight: 500;
}

.menu-item:hover {
  background: var(--hover-bg);
  color: var(--text-color);
}

.menu-item.active {
  background: var(--text-color);
  color: var(--bg-color);
}

.menu-icon {
  margin-right: 10px;
  font-size: 16px;
}

.main-content {
  flex: 1;
  overflow: auto;
  padding: 24px;
}
</style>
