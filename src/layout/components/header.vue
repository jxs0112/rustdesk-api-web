<template>
  <el-icon class="ex-icon" @click="expandOrFoldSlider">
    <el-icon-expand v-if="isMobile || setting.sideIsCollapse"></el-icon-expand>
    <el-icon-fold v-else></el-icon-fold>
  </el-icon>
  <div class="header-logo">
    <img :src="setting.logo" alt="" class="logo">
    <div class="title">{{setting.title}}</div>
  </div>
  <Setting></Setting>
</template>

<script>
  import { defineComponent, computed } from 'vue'
  import HeaderMenu from '@/layout/components/menu/index.vue'
  import Setting from '@/layout/components/setting/index.vue'
  import { useAppStore } from '@/store/app'
  import { useMobile } from '@/utils/useMobile'
  import GTags from '@/layout/components/tags/index.vue'

  export default defineComponent({
    name: 'LayerHeader',
    created () {
    },
    components: { HeaderMenu, Setting, GTags },
    watch: {},
    setup (props) {
      const appStore = useAppStore()
      const setting = computed(() => appStore.setting)
      const { isMobile } = useMobile()
      const expandOrFoldSlider = () => {
        // narrow screen: the same button opens the drawer instead of collapsing
        if (isMobile.value) {
          appStore.toggleMobileMenu()
        } else {
          appStore.sideCollapse()
        }
      }
      return {
        isMobile,
        setting,
        expandOrFoldSlider,
      }
    },

  })
</script>

<style scoped lang="scss">
  .ex-icon {
    height: 100%;
    display: flex;
    align-items: center;
    margin-right: 10px;
    font-size: 16px;
    cursor: pointer;
  }

  .header-logo {
    display: flex;
    height: 100%;
    align-items: center;

    .title {
      display: block;
      margin-left: 10px;
    }

    .logo {
      display: block;
      width: 30px;
      height: 30px;
    }
  }

  @media (max-width: 768px) {
    .ex-icon {
      font-size: 20px;
      padding: 0 6px;
      margin-right: 2px;
      flex: 0 0 auto;
    }
    .header-logo {
      min-width: 0;
      .logo { display: none; }
      .title {
        margin-left: 2px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        font-size: 15px;
      }
    }
  }


</style>
<style lang="scss">

</style>
