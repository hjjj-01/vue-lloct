<template>
    <div class="big-refresh">
        <div class="box">
            <div>普达</div>
            <el-button type="primary" @click="refresh">重置正常已抽</el-button>
            <el-button type="primary" @click="deleteAll">全部删除</el-button>
            <el-button type="primary" @click="refreshBad">重置惩罚已抽</el-button>
        </div>

    </div>
</template>
<script setup>
    import { ref } from 'vue';
    import axios from 'axios';
    import { ElMessage } from 'element-plus';

    const refresh = () => {
        axios.post('http://134.175.18.3:8080/api/Year/pd/resetBig', {
            type: 'name'
        }).then(res => {
            ElMessage.success('已重置抽奖名单');
        }).catch(err => {
            ElMessage.error('重置失败');
        });
    };
    const refreshBad = () => {
        axios.post('http://134.175.18.3:8080/api/Year/pd/resetBigBad', {
            type: 'name'
        }).then(res => {
            ElMessage.success('已重置抽奖名单');
        }).catch(err => {
            ElMessage.error('重置失败');
        });
    };
    const deleteAll = () => {
        axios.post('http://134.175.18.3:8080/api/Year/pd/delBigUser', {
            type: 'name'
        }).then(res => {
            ElMessage.success('已全部删除');
        }).catch(err => {
            ElMessage.error('删除失败');
        });
    };


    const HCrefresh = () => {
        axios.post('http://134.175.18.3:8080/api/Year/hc/resetBig', {
            type: 'name'
        }).then(res => {
            ElMessage.success('已重置抽奖名单');
        }).catch(err => {
            ElMessage.error('重置失败');
        });
    };
    const HCdeleteAll = () => {
        axios.post('http://134.175.18.3:8080/api/Year/hc/delBigUser', {
            type: 'name'
        }).then(res => {
            ElMessage.success('已全部删除');
        }).catch(err => {
            ElMessage.error('删除失败');
        });
    };
</script>
<style scoped>
    .big-refresh {
        width: 100%;
        height: 98vh;
        display: flex;
        flex-direction: column;
        justify-content: start;
        align-items: center;
    }
    .box{
        margin-top: 100px;
    }
    .el-button {
        font-size: 25px;
        width: 200px;
        height: 60px;
        margin-top: 20px;
    }
</style>