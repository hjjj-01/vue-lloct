 <template>
  <div class="mobile-container">
    <div class="header-bg"></div>

    <div class="content-wrapper">
      <div class="header">
        <h2>面试登记</h2>
        <p class="subtitle">拉森普达仓欢迎您的加入</p>
      </div>

      <div class="form-card">
        <div class="section-title">基础个人信息</div>
        
        <div class="input-group">
          <label><i class="el-icon-user"></i> 姓名</label>
          <el-input v-model="commitData.personName" placeholder="请录入真实姓名" clearable></el-input>
        </div>
        
        <div class="input-group">
          <label>电话号码</label>
          <el-input v-model="commitData.phone" type="tel" placeholder="用于联系面试结果" clearable></el-input>
        </div>

        <div class="input-group">
          <label>性别</label>
          <div class="switch-container">
             <div class="gender-box" :class="{ 'is-male': !commitData.gender }" @click="commitData.gender = false">
                <span>男</span>
             </div>
             <div class="gender-box" :class="{ 'is-female': commitData.gender }" @click="commitData.gender = true">
                <span>女</span>
             </div>
          </div>
        </div>

        <div class="input-group">
          <label>出生日期</label>
          <el-date-picker
            v-model="commitData.birthDay"
            type="month"
            placeholder="点击上面2026年可选择年份"
            class="date-picker-full"
            :editable="false"
          />
        </div>

        <div class="divider"></div>
        <!-- <div class="section-title">应聘意向</div> -->

        <div class="input-group">
          <label>最高学历</label>
          <el-select v-model="commitData.education" placeholder="请选择学历" class="full-width">
            <el-option v-for="item in ['初中及以下', '高中', '大专', '本科', '硕士及以上']" :key="item" :label="item" :value="item" />
          </el-select>
        </div>

        <div class="input-group">
          <label>面试岗位</label>
          <el-select v-model="commitData.position" placeholder="请选择岗位" class="full-width">
            <el-option v-for="item in ['保洁','保安','打包员','压包员','质检员','拣货员','异常发货员','发货员','返修车工','质检组长','质检稽查员','库存异常','库维员','盘点员','退货员','海外仓文员','QA员']" :key="item" :label="item" :value="item" />
          </el-select>
        </div>

        <div class="input-group">
          <label>面试渠道</label>
          <el-select v-model="commitData.channel" placeholder="您通过什么了解到我们" class="full-width">
            <el-option v-for="item in ['BOSS直聘','招工牌','二次入职','微信','抖音','传单','内部推荐','其他渠道']" :key="item" :label="item" :value="item" />
          </el-select>
        </div>

        <transition name="el-zoom-in-top">
          <div class="input-group highlight-input" v-if="commitData.channel=='内部推荐'">
            <label>推荐人姓名</label>
            <el-input v-model="commitData.recommendName" placeholder="请输入推荐人姓名"></el-input>
          </div>
        </transition>

        <div class="footer-actions">
          <el-button type="primary" :loading="loading" @click="submitAll" class="submit-btn">
            立即提交登记信息
          </el-button>
          <p class="privacy-tip">提交即代表您同意个人信息用于招聘流程</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
    import { ref } from 'vue';
    import axios from 'axios';
    import { ElMessage } from 'element-plus'; 
    const cameraInput = ref(null);
    const loading = ref(false);
    const commitData = ref({
        personName: '',
        phone: '',
        gender: false,
        birthDay: '',
        education: '',
        channel: '',
        recommendName: '',
        position: '',
        interviewDate: '',
    });

    const getDate = () => {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hour = String(date.getHours()).padStart(2, '0');
        const minute = String(date.getMinutes()).padStart(2, '0');
        const second = String(date.getSeconds()).padStart(2, '0');
        
        return `${year}-${month}-${day}T${hour}:${minute}:${second}`;
    }


    const submitAll = async () => {
        loading.value = true;
        if (commitData.value.birthDay == '' || commitData.value.education == '' || commitData.value.channel == '' || commitData.value.personName == '' || commitData.value.phone == '' || commitData.value.position == '') {
            ElMessage.error('请填写完整信息');
            loading.value = false;
            return;
        }
        commitData.value.interviewDate = getDate();
        axios.post('http://134.175.18.3:8080/api/hr/commitInterview', commitData.value)
           .then(() => {
                ElMessage.success('提交成功');
                commitData.value = {
                    personName: '',
                    phone: '',
                    gender: true,
                    birthDay: '',
                    education: '',
                    channel: '',
                    recommendName: '',
                    position: '',
                }; 
                axios.get('http://134.175.18.3:3000/api/hr/pushCommit')
                .then((res) => {
                    console.log(res);
                    ElMessage.success('通知已发送');
                })
                .catch((e) => {
                    ElMessage.error("推送失败");
                 });
                loading.value = false;
            })
           .catch((e) => {
                ElMessage.error(e.response.data.message);
                loading.value = false;
            });
    };
</script>

<style scoped>
/* 容器设置 */
.mobile-container {
  height: 100vh;
  background-color: #f8fafd;
  position: relative;
  padding-bottom: 40px;
  overflow: auto;
}

/* 顶部背景装饰 */
.header-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 150px;
  background: linear-gradient(135deg, #409eff 0%, #1e80ff 100%);
  border-radius: 0 0 30px 30px;
  z-index: 0;
}

.content-wrapper {
  position: relative;
  z-index: 1;
  padding: 20px 16px;
}

.header {
  text-align: center;
  color: #ffffff;
  margin-bottom: 20px;
}

.header h2 {
  font-size: 24px;
  font-weight: 600;
  margin: 0;
  letter-spacing: 1px;
}

.subtitle {
  font-size: 13px;
  opacity: 0.9;
  margin-top: 8px;
}

.form-card {
  background: #ffffff;
  border-radius: 20px;
  padding: 14px 20px;
  box-shadow: 0 10px 25px rgba(30, 128, 255, 0.1);
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin: 10px 0 20px 0;
  padding-left: 10px;
  border-left: 4px solid #409eff;
}

.input-group {
  margin-bottom: 10px;
}

.input-group label {
  display: block;
  font-size: 14px;
  color: #606266;
  margin-bottom: 7px;
  font-weight: bold;
}

.switch-container {
  display: flex;
  background: #f5f7fa;
  padding: 4px;
  border-radius: 10px;
  gap: 4px;
}

.gender-box {
  flex: 1;
  text-align: center;
  padding: 10px 0;
  border-radius: 8px;
  font-size: 14px;
  color: #909399;
  transition: all 0.3s;
  cursor: pointer;
}

.is-male {
  background: #409eff;
  color: #fff !important;
  box-shadow: 0 4px 10px rgba(64, 158, 255, 0.3);
}

.is-female {
  background: #ff4949;
  color: #fff !important;
  box-shadow: 0 4px 10px rgba(255, 73, 73, 0.3);
}

/* 统一输入框高度和圆角 */
:deep(.el-input__wrapper), 
:deep(.el-select .el-input__wrapper) {
  background-color: #f9fafb !important;
  box-shadow: none !important;
  border: 1px solid #eef0f4;
  border-radius: 10px;
  height: 45px;
}

.full-width, .date-picker-full {
  width: 100% !important;
}

.divider {
  height: 1px;
  background: #f0f2f5;
  margin: 25px 0;
}

.highlight-input {
  background: #f0f7ff;
  padding: 15px;
  border-radius: 12px;
  border: 1px dashed #409eff;
}

/* 提交按钮 */
.submit-btn {
  width: 100%;
  height: 52px;
  font-size: 17px;
  font-weight: 600;
  border-radius: 26px;
  background: linear-gradient(90deg, #409eff, #1e80ff);
  border: none;
  box-shadow: 0 6px 15px rgba(30, 128, 255, 0.3);
  margin-top: 10px;
}

.submit-btn:active {
  transform: scale(0.98);
}

.privacy-tip {
  text-align: center;
  font-size: 12px;
  color: #c0c4cc;
  margin-top: 15px;
}
</style>