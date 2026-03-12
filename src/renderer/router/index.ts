import { createRouter, createWebHashHistory } from 'vue-router';
import Dashboard from '../views/Dashboard.vue';
import AliasDetail from '../views/AliasDetail.vue';
import ObjectBrowser from '../views/ObjectBrowser.vue';
import BucketDetail from '../views/BucketDetail/BucketDetail.vue';

const routes = [
  {
    path: '/',
    name: 'Dashboard',
    component: Dashboard,
  },
  {
    path: '/alias/:alias',
    name: 'AliasDetail',
    component: AliasDetail,
  },
  {
    path: '/alias/:alias/bucket/:bucket',
    name: 'BucketDetail',
    component: BucketDetail
  },
  {
    path: '/alias/:alias/bucket/:bucket/browser/:prefix*',
    name: 'ObjectBrowser',
    component: ObjectBrowser,
  },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

export default router;
