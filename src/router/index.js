import { createRouter, createWebHistory } from 'vue-router'
import interview from '@/component/system/HR/interview.vue'
import probation from '@/component/system/HR/probation.vue'
import BtoC_set from '@/component/system/btoc/BtoC_set.vue'
import BtoC_jh from '@/component/system/btoc/BtoC_jh.vue'
import BtoC_Main from '@/component/system/btoc/BtoC_main.vue'
import repair_set from '@/component/system/repair/repair_set.vue'
import yy_repair_set from '@/component/system/yy_repair/yy_repair_set.vue'
import repair_main from '@/component/system/repair/repair_main.vue'
import yy_repair_main from '@/component/system/yy_repair/yy_repair_main.vue'
import moreMain from '@/component/system/more_repair/moreMain.vue'
import repairMain from '@/component/system/more_repair/repairMain.vue'
import repairCannel from '@/component/system/more_repair/repairCannel.vue'
import hc_repair_main from '@/component/hc/hc_repair_main.vue'
import hc_repair_set from '@/component/hc/hc_repair_set.vue'
import BtoC_maining from '@/component/system/btoc/BtoC_maining.vue'
import hrIndex from '@/component/system/HR/hrIndex.vue'
import hrMain from '@/component/system/HR/hrMain.vue'
import Main from '@/component/fl/component/pc/main.vue'
import accessoriesBase from '@/component/fl/component/pc/accessoriesBase.vue'
import flLogin from '@/component/fl/component/pc/login.vue'
import userManage from '@/component/fl/component/pc/userManage.vue'
import boxManage from '@/component/fl/component/pc/boxManage.vue'
import tuningWave from '@/component/fl/component/pc/tuningWave.vue'
import welcome from '@/component/fl/component/pc/welcome.vue'
import packingMaterials from '@/component/fl/component/packing/packingMaterials.vue'
import packingMachine from '@/component/fl/component/packing/packingMachine.vue'
import maintenanceRecord from '@/component/fl/component/packing/maintenanceRecord.vue'
import pickingManage from '@/component/fl/component/pc/pickingManage.vue'
import positionManage from '@/component/fl/component/pc/positionManage.vue'
import accessoriesInventoryManage from '@/component/fl/component/pc/accessoriesInventoryManage.vue'
import fabricInventoryManage from '@/component/fl/component/pc/fabricInventoryManage.vue'
import boxInventoryManage from '@/component/fl/component/pc/boxInventoryManage.vue'
import storageOrderQuery from '@/component/fl/component/pc/storageOrderQuery.vue'
import exceptionManage from '@/component/fl/component/pc/exceptionManage.vue'
import outboundExceptionManage from '@/component/fl/component/pc/outboundExceptionManage.vue'
import originOrderManage from '@/component/fl/component/pc/originOrderManage.vue'
import outStorageOrderManage from '@/component/fl/component/pc/outStorageOrderManage.vue'
import pickingOrderManage from '@/component/fl/component/pc/pickingOrderManage.vue'
import collectOrderManage from '@/component/fl/component/pc/collectOrderManage.vue'
import deliveryOrderManage from '@/component/fl/component/pc/deliveryOrderManage.vue'
import inventoryFlow from '@/component/fl/component/pc/inventoryFlow.vue'
import stockTakeManage from '@/component/fl/component/pc/stockTakeManage.vue'
import pdaMain from '@/component/fl/component/pda/pdaMain.vue'
import pdaLogin from '@/component/fl/component/pda/pdaLogin.vue'
import pdaPackBox from '@/component/fl/component/pda/pdaPackBox.vue'
import pdaInventoryToStorage from '@/component/fl/component/pda/pdaInventoryToStorage.vue'
import pdaStorageToInventory from '@/component/fl/component/pda/pdaStorageToInventory.vue'
import pdaAccessoryShelving from '@/component/fl/component/pda/pdaAccessoryShelving.vue'
import pdaFabricShelving from '@/component/fl/component/pda/pdaFabricShelving.vue'
import pdaAccessoryDelist from '@/component/fl/component/pda/pdaAccessoryDelist.vue'
import pdaFabricDelist from '@/component/fl/component/pda/pdaFabricDelist.vue'
import pdaFabricUpdate from '@/component/fl/component/pda/pdaFabricUpdate.vue'
import pdaFabricStorageToInventory from '@/component/fl/component/pda/pdaFabricStorageToInventory.vue'
import pdaPickOrder from '@/component/fl/component/pda/pdaPickOrder.vue'
import pdaStorageComplete from '@/component/fl/component/pda/pdaStorageComplete.vue'
import exceptionMain from '@/component/system/exception/exceptionMain.vue'
import pdaPackSku from '@/component/system/packing/pdaPackSku.vue'
import pdaPackSkuRecord from '@/component/system/packing/pdaPackSkuRecord.vue'
import SystemLayout from '@/component/system/SystemLayout.vue'
// import examLogin from '@/component/system/exam/examLogin.vue'
// import examHome from '@/component/system/exam/examHome.vue'
// import examRoom from '@/component/system/exam/examRoom.vue'
// import examResult from '@/component/system/exam/examResult.vue'
// import examAdmin from '@/component/system/exam/examAdmin.vue'
// import examExaminerLogin from '@/component/system/exam/examExaminerLogin.vue'
// import examExaminerHome from '@/component/system/exam/examExaminerHome.vue'
// import examExaminerRecord from '@/component/system/exam/examExaminerRecord.vue'
import pdaFabricBoxShelving from '@/component/fl/component/pda/pdaFabricBoxShelving.vue'
import lendMain from '@/component/system/lend/lendMain.vue'
import lendLogin from '@/component/system/lend/lendLogin.vue'
import lendUserMain from '@/component/system/lend/lendUserMain.vue'
import registerPhoneSet from '@/component/system/exception/registerPhoneSet.vue'
import pdaInStorageCodeShelving from '@/component/fl/component/pda/pdaInStorageCodeShelving.vue'
import pdaExceptionReport from '@/component/fl/component/pda/pdaExceptionReport.vue'
import pdaPickingOrderList from '@/component/fl/component/pda/pdaPickingOrderList.vue'
import pdaPickingDetail from '@/component/fl/component/pda/pdaPickingDetail.vue'
import pdaStorageBind from '@/component/fl/component/pda/pdaStorageBind.vue'
import pdaDeliveryOrderList from '@/component/fl/component/pda/pdaDeliveryOrderList.vue'
import pdaDeliveryCollect from '@/component/fl/component/pda/pdaDeliveryCollect.vue'
import pdaDelivery from '@/component/fl/component/pda/pdaDelivery.vue'
import pdaInventoryCheck from '@/component/fl/component/pda/pdaInventoryCheck.vue'
import pdaInventoryCheckDetail from '@/component/fl/component/pda/pdaInventoryCheckDetail.vue'
import repackSet from '@/component/system/repack/repackSet.vue'
import repackMain from '@/component/system/repack/repackMain.vue'
import storageSet from '@/component/system/storageRecord/storageSet.vue'
import storagePhoneQuery from '@/component/system/storageRecord/storagePhoneQuery.vue'
import storageRecordMain from '@/component/system/storageRecord/storageRecordMain.vue'
import storageMove from '@/component/system/storageRecord/storageMove.vue'
import qaCrawlMain from '@/component/system/qaCrawl/qaCrawlMain.vue'
import outLendMain from '@/component/system/outLend/outLendMain.vue'
import feishuTest from '@/component/system/feishu/feishuTest.vue'
import outLendLogin from '@/component/system/outLend/outLendLogin.vue'
import outLendUserMain from '@/component/system/outLend/outLendUserMain.vue'
import fullInspectionHandoverAdmin from '@/component/system/fullInspectionHandover/fullInspectionHandoverAdmin.vue'
import fullInspectionHandoverStaff from '@/component/system/fullInspectionHandover/fullInspectionHandoverStaff.vue'
import fullInspectionHandoverRegister from '@/component/system/fullInspectionHandover/fullInspectionHandoverRegister.vue'
// import timingReport from '@/component/system/timimg/timingReport.vue'
// import timingProjects from '@/component/system/timimg/timingProjects.vue'
// import timingSummary from '@/component/system/timimg/timingSummary.vue'
// import timingPeople from '@/component/system/timimg/timingPeople.vue'
import {
  hasPermission,
  hasPagePermission,
  loadCurrentUser
} from '@/utils/permission.js'
import permissionManage from '@/component/system/permissionManage.vue'
import forbidden from '@/component/system/forbidden.vue'
import { ElMessage } from 'element-plus'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/btocSet',
      name: 'C单提交',
      component: BtoC_set
    },
    {
      path: '/btocJh',
      name: 'pdaC单拣货',
      component: BtoC_jh
    },
    {
      path: '/btocMain',
      name: 'C单拣货主页',
      component: BtoC_Main
    },
    {
      path: '/login',
      name: '辅料pc登录页',
      component: flLogin
    },
    {
      path: '/system/login',
      name: 'system login',
      component: flLogin
    },
    //辅料系统主页
    {
      path: '/Main',
      name: '辅料系统主页',
      component: Main,
      redirect: '/Main/welcome',
      children: [
        {
          path:'welcome',
          name:'后台欢迎页',
          component:welcome
        },
        {
          path: 'accessoriesBase',
          name: '辅料数据明细',
          component: accessoriesBase
        },
        {
          path: 'boxManage',
          name: '装箱明细',
          component: boxManage
        },
        {
          path: 'userManage',
          alias: 'userManage1',
          name: '辅料用户管理',
          component: userManage,
          meta: {
            permissions: ['fl:user:list', 'system:user:list']
          }
        },
        {
          path: 'positionManage',
          name: '库位管理',
          component: positionManage
        },
        {
          path: 'accessoriesInventoryManage',
          name: '辅料库位库存管理',
          component: accessoriesInventoryManage
        },
        {
          path: 'fabricInventoryManage',
          name: '面料库位库存管理',
          component: fabricInventoryManage
        },
        {
          path: 'boxInventoryManage',
          name: '装箱库存管理',
          component: boxInventoryManage
        },
        {
          path: 'picking',
          name: '拣货管理',
          component: pickingManage
        },
        {
          path: 'storageOrderQuery',
          name: '入库单查询',
          component: storageOrderQuery
        },
        {
          path: 'packing',
          name: '压包管理',
          children: [
            {
              path: 'materials',
              name: '耗材管理',
              component: packingMaterials
            },
            {
              path: 'machine',
              name: '压包机管理',
              component: packingMachine
            },
            {
              path: 'maintenance',
              name: '维护记录',
              component: maintenanceRecord
            },
            
          ]
        },
        {
          path: 'tuningWave',
          name: '调波管理',
          component: tuningWave
        },
        {
          path: 'exceptionManage',
          name: '入库异常管理',
          component: exceptionManage
        },
        {
          path: 'outboundExceptionManage',
          name: '出库异常管理',
          component: outboundExceptionManage
        },
        {
          path: 'originOrderManage',
          name: '来源单管理',
          component: originOrderManage
        },
        {
          path: 'outStorageOrderManage',
          name: '出库单管理', 
          component: outStorageOrderManage
        },
        {
          path: 'pickingOrderManage',
          name: '拣货单管理',
          component: pickingOrderManage
        },
        {
          path: 'collectOrderManage',
          name: '集货单管理',
          component: collectOrderManage
        },
        {
          path: 'deliveryOrderManage',
          name: '发货单管理',
          component: deliveryOrderManage
        },
        {
          path: 'inventoryFlow',
          name: '库存流水',
          component: inventoryFlow
        },
        {
          path: 'stockTakeManage',
          name: '盘点管理',
          component: stockTakeManage
        },
        
        {
          path: 'welcome',
          name: '欢迎使用',
          component: welcome
        }
      ]
    },
    
    {
      path: '/PdaLogin',
      name: '辅料pda登录页',
      component: pdaLogin
    },
    //////////////////////////////
    {
      path: '/pda',
      name: '辅料pda主页',
      component: pdaMain,
      children: [
        {
          path: 'packing',
          name: '辅面料打包',
          component: pdaPackBox
        },
        {
          path: 'accessoriesShelving',
          name: '辅料上架',
          component: pdaAccessoryShelving
        },
        {
          path: 'fabricShelving',
          name: '面料上架',
          component: pdaFabricShelving
        },
        {
          path: 'inStorageCodeShelving',
          name: '入库单上架',
          component: pdaInStorageCodeShelving
        },
        {
          path: 'fabricBoxShelving',
          name: '跺脚架上库位',
          component: pdaFabricBoxShelving
        },
        {
          path: 'inventoryToStorage',
          name: '辅料查询库位',
          component: pdaInventoryToStorage
        },
        {
          path: 'storageToInventory',
          name: '库存查询辅料',
          component: pdaStorageToInventory
        },
        {
          path: 'accessoriesDelist',
          name: '辅料下架',
          component: pdaAccessoryDelist
        },
        {
          path: 'fabricDelist',
          name: '面料下架',
          component: pdaFabricDelist
        },
        {
          path: 'fabricUpdate',
          name: '更新重量',
          component: pdaFabricUpdate
        },
        {
          path: 'fabricStorageToInventory',
          name: '跺脚架查询面料',
          component: pdaFabricStorageToInventory
        },
        {
          path: 'pickOrder',
          name: '取单回单',
          component: pdaPickOrder
        },
        {
          path: 'storageComplete',
          name: '入库完成拍照',
          component: pdaStorageComplete
        },
        {
          path: 'exceptionReport',
          name: '异常提报',
          component: pdaExceptionReport
        },
        {
          path: 'pickingOrderList',
          name: '拣货单拣货',
          component: pdaPickingOrderList
        },
        {
          path: 'pickingDetail/:id',
          name: '拣货作业',
          component: pdaPickingDetail
        },
        {
          path: 'storageBind',
          name: '绑定暂存区',
          component: pdaStorageBind
        },
        {
          path: 'delivery',
          name: '发货',
          component: pdaDelivery
        },
        {
          path: 'deliveryOrderList',
          name: '发货单集货',
          component: pdaDeliveryOrderList
        },
        {
          path: 'deliveryCollect/:id',
          name: '集货作业',
          component: pdaDeliveryCollect
        },
        {
          path: 'inventoryCheck',
          name: '辅料盘点',
          component: pdaInventoryCheck
        },
        {
          path: 'inventoryCheckDetail',
          name: '盘点详情',
          component: pdaInventoryCheckDetail
        },
      ]
    },
    {
      path: '/pdaPackSkuRecord',
      name: 'PDA打包记录',
      component: pdaPackSkuRecord
    },
    
    {
      path: '/repairSet',
      name: '普达车工提交页面',
      component: repair_set
    },
    {
      path: '/YYrepairSet',
      name: '雅艺车工提交页面',
      component: yy_repair_set
    },
    {
      path: '/hc/repairMain',
      name: '好春不良后台',
      component: hc_repair_main
    },
    {
      path: '/hc/repairSet',
      name: '好春车工提交',
      component: hc_repair_set
    },
    {
      path: '/btocMaining',
      name: 'C单拣货记录表',
      component: BtoC_maining
    },
    //面试手机页面
    {
      path: '/hrIndex',
      name: '面试',
      component: hrIndex,
      children: [
        {
          path: 'interview',
          name: 'interview',
          component: interview
        },
        {
          path: 'probation',
          name: 'probation',
          component: probation
        }
      ]
    },
    ////////////////////////////////////////////////////
    {
      path: '/exception/registerPhoneSet',
      name: '注册手机号设置',
      component: registerPhoneSet
    },
    {
      path: '/packSku',
      name: 'PDA打包',
      component: pdaPackSku
    },
    {
      path: '/repackSet',
      name: '预包核验',
      component: repackSet
    },
    {
      path: '/storageSet',
      name: '库位登记',
      component: storageSet
    },
    {
      path: '/storagePhoneQuery',
      name: '库位登记查询',
      component: storagePhoneQuery
    },
    {
      path: '/storageMove',
      name: '库位移动',
      component: storageMove
    },
    /////////////////////考试系统手机端/////////////////////
    // {
    //   path: '/exam/login',
    //   name: '考试登录',
    //   component: examLogin
    // },
    // {
    //   path: '/exam/home',
    //   name: '考试主页',
    //   component: examHome
    // },
    // {
    //   path: '/exam/room',
    //   name: '考场',
    //   component: examRoom
    // },
    // {
    //   path: '/exam/result/:recordId?',
    //   name: 'exam-result',
    //   component: examResult
    // },
    // {
    //   path: '/exam/examiner/login',
    //   name: 'examiner-login',
    //   redirect: '/exam/login'
    // },
    // {
    //   path: '/exam/examiner/home',
    //   name: 'examiner-home',
    //   component: examExaminerHome
    // },
    // {
    //   path: '/exam/examiner/record/:recordId',
    //   name: 'examiner-record',
    //   component: examExaminerRecord
    // },
    ////////////////////////////////////////////////////
    /////////////////////借用登记系统手机端/////////////////////
    {
      path: '/lend/login',
      name: '借用登记登录',
      component: lendLogin
    },
    {
      path: '/lend/user',
      name: '借用登记主页',
      component: lendUserMain
    },
    {
      path: '/lend/main',
      name: '借用登记后台',
      component: lendMain
    },
    {
      path: '/outLend/login',
      name: '出库登记登录',
      component: outLendLogin
    },
    {
      path: '/outLend/user',
      name: '出库登记主页',
      component: outLendUserMain
    },
    ////////////////////////////////////////////////////
    /////////////////////全检交接系统/////////////////////
    {
      path: '/fullInspectionHandover/staff',
      name: '全检员工操作',
      component: fullInspectionHandoverStaff
    },
    {
      path: '/fullInspectionHandover/register',
      name: '全检交接登记',
      component: fullInspectionHandoverRegister
    },
    {
      path: '/repairCannel',
      name: '不良操作',
      component: repairCannel
    },
    ////////////////////////////////////////////////////
    {
      path: '/system',
      name: '整合系统',
      component: SystemLayout,
      redirect: '/system/btocMain',
      children: [
        {
          path: '403',
          name: '无权访问',
          component: forbidden
        },
        {
          path: 'btocMain',
          name: 'C单拣货主页',
          component: BtoC_Main
        },
        {
          path: 'pdaPackSkuRecord',
          name: 'PDA打包记录',
          component: pdaPackSkuRecord
        },
        {
          path: 'PDrepairMain',
          name: '车工返工后台',
          component: repair_main
        },
        {
          path: 'YYrepairMain',
          name: '雅艺不良后台',
          component: yy_repair_main
        },
        {
          path: 'moreMain',
          name: '多货后台',
          component: moreMain
        },
        {
          path: 'repairMain',
          name: '不良操作后台',
          component: repairMain
        },
        {
          path: 'btocMaining',
          name: 'C单拣货记录表',
          component: BtoC_maining
        },
        {
          path: 'hrMain',
          name: '面试后台',
          component: hrMain
        },
        // {
        //   path: 'examAdmin',
        //   name: '考试管理后台',
        //   component: examAdmin
        // },
        {
          path: 'lendMain',
          name: '借用登记后台',
          component: lendMain
        },
        {
          path: 'outLendMain',
          name: '出库登记后台',
          component: outLendMain
        },
        {
          path: 'exceptionMain',
          name: '异常登记后台',
          component: exceptionMain
        },
        {
          path: 'repackMain',
          name: '预压核验后台',
          component: repackMain
        },
        {
          path: 'storageRecordMain',
          name: '库位登记后台',
          component: storageRecordMain
        },
        {
          path: 'qaCrawlMain',
          name: 'QA不良爬取',
          component: qaCrawlMain
        },
        {
          path: 'feishuTest',
          name: '飞书接口测试',
          component: feishuTest
        },
        {
          path: 'fullInspectionHandoverAdmin',
          name: '全检交接后台',
          component: fullInspectionHandoverAdmin
        },
        // { path: 'timingProjects', name: '计时项目管理', component: timingProjects },
        // { path: 'timingSummary', name: '计时汇总', component: timingSummary },
        // { path: 'timingPeople', name: '提交人管理', component: timingPeople },
        {
          path: 'userManage',
          name: '用户管理',
          component: userManage,
          meta: { permission: 'system:user:list' }
        },
        {
          path: 'permissionManage',
          name: '权限管理',
          component: permissionManage,
          meta: { permission: 'system:auth:manage' }
        }
      ]
    },
    // { path: '/timing/report', name: '计时汇报', component: timingReport }
  ],
})

router.beforeEach(async (to, from, next) => {
  if (to.path.startsWith('/system')) {
    // /system/login 是匿名入口，其余 system 页面必须持有与 fl 共用的 JWT。
    if (to.path === '/system/login') {
      next();
      return;
    }
    const token = localStorage.getItem('token');
    const nickname = localStorage.getItem('nickname');
    if (!token || !nickname) {
      next('/system/login');
    } else {
      // 权限控制：首次进入 system 时加载当前用户权限。
      if (!localStorage.getItem('permissions')) {
        try { await loadCurrentUser() } catch (e) { next('/system/login'); return; }
      }
      if (to.path !== '/system' && to.path !== '/system/403' && !hasPagePermission(to.path)) {
        next('/system/403');
        return;
      }
      next();
    }
  } else if (to.path.startsWith('/Main')) {
    const token = localStorage.getItem('token');
    const nickname = localStorage.getItem('nickname');
    if (!token || !nickname) {
      next('/login');
    } else {
      // 辅料页面也要使用同一份权限缓存。登录后如果权限缓存尚未加载，
      // 先从后端刷新，避免“数据库已分配权限但浏览器仍没有权限”的情况。
      // 已有缓存时不再每次切换菜单都请求 /api/auth/me，避免失效 JWT
      // 触发多次 401 与重复导航。
      if (localStorage.getItem('permissions') === null) {
        try {
          await loadCurrentUser();
        } catch (e) {
          next('/login');
          return;
        }
      }

      const permissionMeta = to.matched
        .map(record => record.meta || {})
        .find(meta => meta.permission || meta.permissions);
      const requiredPermissions = permissionMeta?.permissions
        || (permissionMeta?.permission ? [permissionMeta.permission] : []);
      const canAccess = requiredPermissions.length === 0
        || requiredPermissions.some(permission => hasPermission(permission));

      if (!canAccess) {
        ElMessage.error('当前用户没有访问该功能的权限');
        next('/Main/welcome');
        return;
      }

      next();
    }
  }   else if (to.path.startsWith('/pda')) {
    const token = localStorage.getItem('token');
    if (!token) {
      next('/PdaLogin');
    } else {
      next();
    }
  }
  //  else if (to.path.startsWith('/exam')) {
  //   if (to.path.startsWith('/exam/examiner')) {
  //     const examinerUser = localStorage.getItem('examinerUser');
  //     if (!examinerUser && to.path !== '/exam/examiner/login') {
  //       next('/exam/examiner/login');
  //     } else {
  //       next();
  //     }
  //     return;
  //   }
  //   const examUser = localStorage.getItem('examUser');
  //   if (!examUser && to.path !== '/exam/login') {
  //     next('/exam/login');
  //   } else {
  //     next();
  //   }
  // } 
  else if (to.path === '/lend/user') {
    const lendUserName = localStorage.getItem('lendUserName');
    if (!lendUserName && to.path !== '/lend/login') {
      next('/lend/login');
    } else {
      next();
    }
  } else {
    next();
  }
});

export default router
