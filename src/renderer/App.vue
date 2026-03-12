<template>
  <a-config-provider :theme="themeConfig">
    <div class="app-container" :style="cssVars">
      <div class="title-bar">
        <div class="traffic-lights"></div>
      </div>
      
      <div class="content-area">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </div>
    </div>
  </a-config-provider>
</template>

<script lang="ts" setup>
import { reactive, computed, onMounted, provide, ref, watch } from 'vue';
import { theme } from 'ant-design-vue';

const currentTheme = ref<'light' | 'dark'>(localStorage.getItem('theme') as 'light' | 'dark' || 'dark');

// Detect system theme if not set
if (!localStorage.getItem('theme')) {
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    currentTheme.value = 'light';
  }
}

const toggleTheme = () => {
  currentTheme.value = currentTheme.value === 'light' ? 'dark' : 'light';
  localStorage.setItem('theme', currentTheme.value);
};

provide('theme', {
  currentTheme,
  toggleTheme
});

  const themeConfig = computed(() => {
  const isDark = currentTheme.value === 'dark';
  return {
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: isDark ? '#FFFFFF' : '#000000',
      colorBgBase: isDark ? '#1C1C1E' : '#FFFFFF',
      colorBgContainer: isDark ? '#2C2C2E' : '#F5F5F7',
      colorText: isDark ? '#FFFFFF' : '#000000',
      colorTextSecondary: isDark ? '#EBEBF5' : '#86868B',
      borderRadius: 10,
      fontFamily: "'EnglishFont', 'ChineseFont', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    },
    components: {
      Table: {
        colorBgContainer: isDark ? '#2C2C2E' : '#FFFFFF',
        colorText: isDark ? '#FFFFFF' : '#000000',
        colorTextHeading: isDark ? '#EBEBF5' : '#000000',
        borderColor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#f0f0f0',
        headerBg: isDark ? '#1C1C1E' : '#fafafa',
        headerColor: isDark ? '#EBEBF5' : '#000000',
        rowHoverBg: isDark ? '#3A3A3C' : '#f5f5f5',
        colorPrimary: isDark ? '#FFFFFF' : '#000000',
      },
      Button: {
        colorPrimary: isDark ? '#FFFFFF' : '#000000',
        algorithm: true, // Enable algorithm to generate hover colors
      },
      Tabs: {
        colorPrimary: isDark ? '#FFFFFF' : '#000000',
      },
      Switch: {
        colorPrimary: isDark ? '#FFFFFF' : '#000000',
      }
    }
  };
});

const cssVars = computed(() => {
  const isDark = currentTheme.value === 'dark';
  return {
    '--bg-color': isDark ? '#1C1C1E' : '#FFFFFF',
    '--card-bg': isDark ? '#2C2C2E' : '#F5F5F7',
    '--text-color': isDark ? '#FFFFFF' : '#000000',
    '--text-secondary': isDark ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)',
    '--border-color': isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
    '--hover-bg': isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
    '--card-hover-bg': isDark ? '#3A3A3C' : '#FFFFFF',
    '--shadow-color': isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.1)',
  };
});
</script>

<style>
@font-face {
  font-family: 'EnglishFont';
  src: url('../../resources/fonts/english.ttf') format('truetype');
  font-weight: normal;
  font-style: normal;
}

@font-face {
  font-family: 'ChineseFont';
  src: url('../../resources/fonts/chinese.ttf') format('truetype');
  font-weight: normal;
  font-style: normal;
}

html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  background-color: var(--bg-color);
  font-family: 'EnglishFont', 'ChineseFont', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  overflow: hidden;
  color: var(--text-color);
  transition: background-color 0.3s, color 0.3s;
}

#app {
  height: 100%;
}

.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: var(--bg-color);
  transition: background-color 0.3s;
}

.title-bar {
  height: 38px;
  display: flex;
  align-items: center;
  padding-left: 16px;
  background: transparent;
  -webkit-app-region: drag;
  user-select: none;
}

.traffic-lights {
  display: flex;
  gap: 8px;
}

.traffic-lights::before,
.traffic-lights::after,
.traffic-lights > div {
  content: '';
  width: 12px;
  height: 12px;
  border-radius: 50%;
  display: block;
}

.traffic-lights::before { background: #FF5F57; }
.traffic-lights::after { background: #FEBBC2; }
.traffic-lights > div { background: #28C840; }

.content-area {
  flex: 1;
  overflow: auto;
  padding: 20px;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: var(--text-secondary);
  border-radius: 4px;
}
::-webkit-scrollbar-thumb:hover {
  background: var(--text-color);
}
</style>
