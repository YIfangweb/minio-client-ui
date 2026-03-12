<template>
  <div class="connection-card" @click="$emit('click')" :style="{ '--card-color': color }">
    <div class="card-icon">
      <cloud-server-outlined />
    </div>
    <div class="card-content">
      <div class="card-header">
        <div class="card-title" :title="alias">{{ alias }}</div>
        <div class="card-api-tag">S3v4</div>
      </div>
      <div class="card-info">
        <div class="info-row">
          <link-outlined />
          <span class="url-text" :title="url">{{ url }}</span>
        </div>
      </div>
    </div>
    <div class="card-actions">
       <a-dropdown>
          <a-button type="text" shape="circle" class="more-btn" @click.stop>
              <more-outlined />
          </a-button>
          <template #overlay>
            <a-menu>
              <a-menu-item key="delete" danger @click.stop="$emit('delete')">
                  <delete-outlined /> {{ $t('dashboard.delete') }}
              </a-menu-item>
            </a-menu>
          </template>
       </a-dropdown>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue';
import { 
  CloudServerOutlined, 
  MoreOutlined, 
  DeleteOutlined,
  LinkOutlined
} from '@ant-design/icons-vue';

const props = defineProps<{
  alias: string;
  url: string;
  accessKey?: string;
}>();

defineEmits(['click', 'delete']);

const colors = [
  '#0A84FF', // Blue
  '#BF5AF2', // Purple
  '#FF375F', // Pink
  '#FF9F0A', // Orange
  '#30D158', // Green
];

const color = computed(() => {
  let hash = 0;
  for (let i = 0; i < props.alias.length; i++) {
    hash = props.alias.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
});
</script>

<style scoped>
.connection-card {
  background: var(--card-bg);
  border-radius: 16px;
  padding: 20px;
  display: flex;
  align-items: flex-start;
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  cursor: pointer;
  position: relative;
  border: 1px solid var(--border-color);
  height: 140px;
}

.connection-card:hover {
  transform: translateY(-4px);
  background: var(--card-hover-bg);
  box-shadow: 0 12px 32px var(--shadow-color);
  border-color: var(--card-color);
}

.card-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  margin-right: 16px;
  background: linear-gradient(135deg, var(--card-color), rgba(255, 255, 255, 0.1));
  color: #fff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.card-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  padding-right: 30px;
}

.card-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-color);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-api-tag {
  font-size: 10px;
  background: var(--hover-bg);
  padding: 2px 6px;
  border-radius: 4px;
  color: var(--text-secondary);
}

.card-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: auto;
}

.info-row {
  display: flex;
  align-items: center;
  color: var(--text-secondary);
  font-size: 13px;
}

.info-row .anticon {
  margin-right: 8px;
  font-size: 14px;
}

.url-text {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: inherit;
}

.card-actions {
  position: absolute;
  top: 12px;
  right: 12px;
  opacity: 0;
  transition: opacity 0.2s;
}

.connection-card:hover .card-actions {
  opacity: 1;
}

.more-btn {
  color: var(--text-secondary);
}
.more-btn:hover {
  color: var(--text-color);
  background: var(--hover-bg);
}
</style>
