<div align="center">
  <a href="https://min.io" target="_blank">
    <img src="public/logo.jpg" alt="MinIO Client UI Logo" width="120" height="120">
  </a>

  <h1 align="center">MinIO Client UI</h1>

  <p align="center">
    一款现代、跨平台的 MinIO 客户端 (mc) 图形化管理工具。
    <br />
    基于 <strong>Electron</strong>, <strong>Vue 3</strong>, 和 <strong>Ant Design Vue</strong> 构建。
    <br />
    <br />
    <a href="https://github.com/YIfangweb/minio-client-ui/issues">报告 Bug</a>
    ·
    <a href="https://github.com/YIfangweb/minio-client-ui/pulls">提交功能请求</a>
  </p>
</div>

<div align="center">

![Electron](https://img.shields.io/badge/Electron-31.0.0-47848F?style=flat-square&logo=electron&logoColor=white)
![Vue](https://img.shields.io/badge/Vue.js-3.5.13-4FC08D?style=flat-square&logo=vue.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5.0-646CFF?style=flat-square&logo=vite&logoColor=white)
![License](https://img.shields.io/badge/License-Proprietary-red?style=flat-square)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey?style=flat-square)

</div>

---

## 📖 简介

**MinIO Client UI** 是一款专为简化 MinIO 和 S3 兼容对象存储管理而设计的桌面应用程序。它将强大的命令行工具 `mc` 封装在用户友好的图形界面中，让对象存储操作变得触手可及。

无论你是需要管理多个环境的开发者，还是负责处理存储桶和策略的管理员，MinIO Client UI 都能为你提供流畅的使用体验。

## ✨ 功能特性

- 🔌 **多环境管理**：轻松切换多个 MinIO/S3 环境 (Aliases)。
- 🪣 **存储桶操作**：便捷地创建、删除和查看存储桶信息。
- 📂 **文件浏览器**：
  - 浏览存储桶和文件夹结构。
  - **上传** 文件和文件夹（支持拖拽上传）。
  - **下载** 对象直接保存到本地。
  - **新建文件夹** 以组织你的数据。
  - 预览文件详情（大小、最后修改时间）。
- 🔄 **自动更新**：内置自动更新机制，确保应用始终保持最新版本。
- 🎨 **现代 UI**：基于 Ant Design Vue 构建的清爽响应式界面。
- 🌍 **国际化**：支持简体中文 (zh-CN) 和英文 (English)。
- 🌓 **深色模式**：支持浅色/深色主题切换，适应不同使用场景。

## 🛠️ 技术栈

- **核心框架**: [Electron](https://www.electronjs.org/)
- **前端框架**: [Vue 3](https://vuejs.org/) (Composition API)
- **UI 组件库**: [Ant Design Vue](https://antdv.com/)
- **构建工具**: [Vite](https://vitejs.dev/)
- **开发语言**: [TypeScript](https://www.typescriptlang.org/)
- **状态管理**: Vue Reactivity System
- **路由管理**: [Vue Router](https://router.vuejs.org/)
- **后端 CLI**: [MinIO Client (mc)](https://min.io/docs/minio/linux/reference/minio-mc.html)

## 🚀 快速开始

### 前置要求

- [Node.js](https://nodejs.org/) (v16 或更高版本)
- [npm](https://www.npmjs.com/) 或 [yarn](https://yarnpkg.com/)

### 安装步骤

1. **克隆仓库**
   ```bash
   git clone https://github.com/YIfangweb/minio-client-ui.git
   cd minio-client-ui
   ```

2. **安装依赖**
   ```bash
   npm install
   ```

3. **准备 MinIO Client 二进制文件**
   确保将 `mc` 二进制文件放置在正确的目录中：
   - Windows: `resources/bin/mc.exe`
   - macOS/Linux: `resources/bin/mc`
   
   > 你可以从 [MinIO 官网下载](https://min.io/download) 官方二进制文件。

4. **启动开发服务器**
   ```bash
   npm run dev
   ```

### 打包构建

为你的操作系统创建可分发的安装包：

```bash
npm run build
```

构建产物将位于 `release` 目录中。

## 📂 项目结构

```
minio-client-ui/
├── dist/                # 前端构建产物
├── dist-electron/       # 主进程构建产物
├── public/              # 静态资源 (图标, Logo)
├── resources/
│   └── bin/             # 外部二进制文件 (mc.exe)
├── src/
│   ├── main/            # Electron 主进程
│   ├── preload/         # 预加载脚本 (IPC 桥接)
│   └── renderer/        # Vue 3 前端应用
│       ├── components/  # 可复用 UI 组件
│       ├── locales/     # i18n 翻译文件
│       ├── router/      # Vue Router 配置
│       ├── views/       # 页面视图
│       └── ...
├── electron-builder.yml # Electron Builder 配置
├── package.json         # 项目依赖和脚本
└── ...
```

## 📄 版权说明

**版权所有 © 2026 onewayx. 保留所有权利。**

本项目仅供**个人学习和非商业使用**。

未经作者明确书面许可，**严禁**进行以下行为：
1. **商业使用**：将本项目或其任何部分用于商业目的、盈利活动或作为商业产品的一部分。
2. **修改**：修改、反编译、逆向工程或基于本项目创建衍生作品。
3. **复制与分发**：复制、分发、转载本项目源代码或二进制文件（包括但不限于发布到其他平台、镜像站点或作为私有库）。

任何违反上述条款的行为均构成侵权，作者保留追究法律责任的权利。

## 📞 联系方式

项目链接: [https://github.com/YIfangweb/minio-client-ui](https://github.com/YIfangweb/minio-client-ui)

---

<div align="center">
  <sub>Built with ❤️ by <a href="https://github.com/YIfangweb">onewayx</a></sub>
</div>
