<template>
  <div>
    <router-view v-slot="{ Component }">
      <transition name="fade" mode="out-in">
        <component :is="Component" :key="$route.fullPath" />
      </transition>
    </router-view>
  </div>
</template>
<script setup>
</script>
<style>
html, body {
    margin: 0;
    padding: 0;
    height: 100%;
    background-color: #f0f2f5;
}

#app {
    width: 99vw;
    height: 98vh;
    padding-top: 10px;
    display: flex;
    justify-content: center;
    align-items: start;
}

.el-table--enable-row-hover .el-table__body tr:hover > td {
    background-color: #dfe6e9 !important;
}

.el-table__body tr.hover-row > td {
    background-color: #dfe6e9 !important;
}
</style>
