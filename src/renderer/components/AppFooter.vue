<template>
  <footer class="app-footer">
    <div class="links">
      <a href="https://github.com/YIfangweb" target="_blank" @click.prevent="openLink('https://github.com/YIfangweb')">
        <github-outlined />
      </a>
      <a href="https://gitee.com/webwithoutlove" target="_blank" @click.prevent="openLink('https://gitee.com/webwithoutlove')">
        <svg class="gitee-svg" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" fill="currentColor">
          <path d="M512 1024q-104 0-199-40-92-39-163-110T40 711Q0 616 0 512t40-199Q79 221 150 150T313 40q95-40 199-40t199 40q92 39 163 110t110 163q40 95 40 199t-40 199q-39 92-110 163T711 984q-95 40-199 40z m259-569H480q-10 0-17.5 7.5T455 480v64q0 10 7.5 17.5T480 569h177q11 0 18.5 7.5T683 594v13q0 31-22.5 53.5T607 683H367q-11 0-18.5-7.5T341 657V417q0-31 22.5-53.5T417 341h354q11 0 18-7t7-18v-63q0-11-7-18t-18-7H417q-38 0-72.5 14T283 283q-27 27-41 61.5T228 417v354q0 11 7 18t18 7h373q46 0 85.5-22.5t62-62Q796 672 796 626V480q0-10-7-17.5t-18-7.5z"></path>
        </svg>
      </a>
    </div>
    
    <div class="copyright">© 2026 onewayx.studio</div>

    <div class="update-action">
      <a-button type="link" size="small" :loading="checking" @click="checkUpdate" style="color: var(--text-secondary)">
        {{ updateText }}
      </a-button>
    </div>

    <a-modal
      v-model:open="showProgress"
      :title="$t('update.downloading')"
      :footer="null"
      :closable="false"
      :maskClosable="false"
      width="300px"
    >
      <div style="text-align: center; padding: 20px 0;">
        <a-progress type="circle" :percent="downloadPercent" />
        <p style="margin-top: 16px; margin-bottom: 0; color: var(--text-secondary)">{{ downloadSpeed }}</p>
      </div>
    </a-modal>
  </footer>
</template>

<script lang="ts" setup>
import { ref, onMounted } from 'vue';
import { GithubOutlined } from '@ant-design/icons-vue';
import { Modal, message } from 'ant-design-vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

const openLink = (url: string) => {
  window.open(url, '_blank');
};

const checking = ref(false);
const showProgress = ref(false);
const downloadPercent = ref(0);
const downloadSpeed = ref('');
const updateText = ref(t('update.check'));

const checkUpdate = async () => {
  if (checking.value) return;
  if (!window.updater) {
    message.warning(t('update.error'));
    return;
  }
  
  checking.value = true;
  updateText.value = t('update.checking');
  try {
    await window.updater.checkForUpdate();
  } catch (e) {
    console.error(e);
    message.error(t('update.error'));
    checking.value = false;
    updateText.value = t('update.check');
  }
};

onMounted(() => {
  if (window.updater) {
    window.updater.onUpdateAvailable((_event, info) => {
      checking.value = false;
      updateText.value = t('update.available');
      Modal.confirm({
        title: t('update.available'),
        content: t('update.confirmDownload', { version: info.version }),
        okText: t('update.download'),
        cancelText: t('update.later'),
        onOk: () => {
          window.updater.downloadUpdate();
          showProgress.value = true;
        },
        onCancel: () => {
            updateText.value = t('update.check');
        }
      });
    });

    window.updater.onUpdateNotAvailable(() => {
      checking.value = false;
      updateText.value = t('update.check');
      message.info(t('update.notAvailable'));
    });

    window.updater.onUpdateError((_event, err) => {
      checking.value = false;
      updateText.value = t('update.check');
      showProgress.value = false;
    });

    window.updater.onDownloadProgress((_event, progress) => {
      downloadPercent.value = Math.round(progress.percent);
      const speed = (progress.bytesPerSecond / 1024 / 1024).toFixed(2);
      downloadSpeed.value = `${speed} MB/s`;
    });

    window.updater.onUpdateDownloaded(() => {
      showProgress.value = false;
      Modal.confirm({
        title: t('update.downloaded'),
        content: t('update.confirmInstall'),
        okText: t('update.restart'),
        cancelText: t('update.later'),
        onOk: () => {
          window.updater.quitAndInstall();
        }
      });
    });
  }
});
</script>

<style scoped>
.app-footer {
  margin-top: auto;
  padding: 20px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: var(--text-secondary);
  font-size: 12px;
}

.links {
  display: flex;
  gap: 16px;
}

.links a {
  color: var(--text-secondary);
  font-size: 18px;
  transition: color 0.3s;
  display: flex;
  align-items: center;
}

.links a:hover {
  color: var(--text-color);
}

.update-icon {
  width: 1em;
  height: 1em;
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>
