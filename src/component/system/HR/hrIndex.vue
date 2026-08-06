<template>
  <div class="mobile-container">
    <div v-if="route.path == '/hrIndex'" class="entry-wrapper">
      <div class="header-section">
        <div class="brand-logo">LS</div>
        <h2>拉森普达仓</h2>
      </div>

      <div class="menu-grid">
        <div class="menu-item interview" @click="router.push('/hrIndex/interview')">
          <div class="icon-box">
            <i class="el-icon-document-add"></i>
          </div>
          <div class="menu-info">
            <span class="main-title">面试登记</span>
            <span class="sub-title">面试人员登记信息</span>
          </div>
          <div class="arrow">
            <i class="el-icon-arrow-right"></i>
          </div>
        </div>

        <div class="menu-item probation" @click="router.push('/hrIndex/probation')">
          <div class="icon-box">
            <i class="el-icon-set-up"></i>
          </div>
          <div class="menu-info">
            <span class="main-title">试岗登记</span>
            <span class="sub-title">试岗流程与结果确认</span>
          </div>
          <div class="arrow">
            <i class="el-icon-arrow-right"></i>
          </div>
        </div>
      </div>

      <div class="footer-stats">
        <p>© 2026 拉森普达仓储部</p>
      </div>
    </div>

    <router-view v-slot="{ Component }">
      <transition name="fade-transform" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>
  </div>
</template>

<script setup>
import { useRouter, useRoute } from 'vue-router';
const router = useRouter();
const route = useRoute();

const handleProbation = () => {
  // 预留试岗登记逻辑
  console.log('试岗登记跳转');
};
</script>

<style scoped>
/* 基础容器背景渐变 */
.mobile-container {
  min-height: 100vh;
  background-color: #f8fbff;
  padding: 5px;
  box-sizing: border-box;
}

/* 顶部设计 */
.header-section {
  text-align: center;
  padding: 40px 0 30px;
}

.brand-logo {
  width: 60px;
  height: 60px;
  background: linear-gradient(135deg, #75c755 0%, #43e25e 100%);
  color: white;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: bold;
  margin: 0 auto 15px;
  box-shadow: 0 10px 20px rgba(2, 177, 60, 0.2);
}

.header-section h2 {
  font-size: 24px;
  color: #2c3e50;
  margin: 0;
  letter-spacing: 1px;
}

.welcome-text {
  font-size: 14px;
  color: #94a3b8;
  margin-top: 8px;
}

/* 入口卡片设计 */
.menu-grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 20px;
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 24px;
  background: white;
  border-radius: 20px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  cursor: pointer;
  position: relative;
  overflow: hidden;
}

.menu-item:active {
  transform: scale(0.97);
  background-color: #f1f5f9;
}

.icon-box {
  width: 54px;
  height: 54px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  margin-right: 18px;
}

/* 针对不同入口的颜色设计 */
.interview .icon-box {
  background: rgba(64, 158, 255, 0.1);
  color: #409eff;
}

.probation .icon-box {
  background: rgba(103, 194, 58, 0.1);
  color: #67c23a;
}

.menu-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.main-title {
  font-size: 18px;
  font-weight: 600;
  color: #1e293b;
}

.sub-title {
  font-size: 13px;
  color: #64748b;
  margin-top: 4px;
}

.arrow {
  color: #cbd5e1;
  font-size: 18px;
}

/* 底部脚注 */
.footer-stats {
  margin-top: 60px;
  text-align: center;
}

.footer-stats p {
  font-size: 12px;
  color: #cbd5e1;
}

/* 路由切换动画 */
.fade-transform-enter-active,
.fade-transform-leave-active {
  transition: all 0.3s;
}

.fade-transform-enter-from {
  opacity: 0;
  transform: translateX(30px);
}

.fade-transform-leave-to {
  opacity: 0;
  transform: translateX(-30px);
}
</style>