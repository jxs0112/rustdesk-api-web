<template>
  <el-config-provider :locale="appStore.setting.locale.value">
    <el-container :style="{'--sideBarWidth': sideBarWidth}">
      <div v-if="isMobile && appStore.setting.mobileMenuOpen" class="mobile-menu-mask"
           @click="appStore.closeMobileMenu()"></div>
      <el-aside :width="leftWidth" class="app-left" :class="{'mobile-open': appStore.setting.mobileMenuOpen}">
        <g-aside></g-aside>
      </el-aside>
      <el-container class="app-container ">
        <el-header class="app-header">
          <g-header></g-header>
        </el-header>
        <div class="header-tags">
          <tags></tags>
        </div>

        <el-main class="app-main">
          <router-view v-slot="{ Component }">
            <transition mode="out-in" name="el-fade-in-linear">
              <keep-alive :include="cachedTags">
                <component :is="Component"/>
              </keep-alive>
            </transition>
          </router-view>
        </el-main>
      </el-container>
    </el-container>
  </el-config-provider>
</template>

<script setup>
  import { useAppStore } from '@/store/app'
  import { useTagsStore } from '@/store/tags'
  import { ref, computed, watch } from 'vue'
  import { useRoute } from 'vue-router'
  import { useMobile } from '@/utils/useMobile'
  import Tags from '@/layout/components/tags/index.vue'
  import GAside from '@/layout/components/aside.vue'
  import GHeader from '@/layout/components/header.vue'

  const appStore = useAppStore()
  const tagStore = useTagsStore()
  const { isMobile } = useMobile()
  const route = useRoute()
  const sideBarWidth = computed(() => appStore.setting.locale.sideBarWidth)
  // in the drawer the sidebar is always expanded, whatever the desktop collapse state
  const leftWidth = computed(() => isMobile.value ? '240px' : (appStore.setting.sideIsCollapse ? '64px' : 'var(--sideBarWidth)'))
  watch(() => route.fullPath, () => appStore.closeMobileMenu())
  watch(isMobile, (v) => { if (!v) appStore.closeMobileMenu() })

  const cachedTags = ref([])

  cachedTags.value = tagStore.cached
</script>

<style lang="scss" scoped>
.app-header {
  background-color: #3f454b;
  color: var(--basicWhite);
  display: flex;
  height: 50px;
}

.header-tags {
  height: auto;
  border-bottom: 1px solid #eee;
  display: flex;
  padding: 0;
}

.app-left {
  transition: width 0.5s;
}

.app-container {
  min-height: 100vh;
}

@media (max-width: 768px) {
  .app-header {
    padding: 0 10px;
  }
  // sidebar becomes an off-canvas drawer; content takes the full width
  .app-left {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 2001;
    transform: translateX(-100%);
    transition: transform 0.25s ease;
    box-shadow: 2px 0 12px rgba(0, 0, 0, 0.25);

    &.mobile-open {
      transform: translateX(0);
    }
  }
  .mobile-menu-mask {
    position: fixed;
    inset: 0;
    z-index: 2000;
    background: rgba(0, 0, 0, 0.45);
  }
  .app-container {
    width: 100%;
    min-width: 0;
  }
  // keep the page tags (they are the quick switcher), just let them scroll
  .header-tags {
    overflow-x: auto;
    overflow-y: hidden;
    flex-wrap: nowrap;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }

    :deep(.tag) {
      flex: 0 0 auto;
    }
  }
  .app-main {
    padding: 10px;
  }
}
</style>


