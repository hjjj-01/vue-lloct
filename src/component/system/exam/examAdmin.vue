<template>
  <div style="padding: 20px;">
    <el-tabs v-model="activeTab">
      <!-- 题库管理 -->
      <el-tab-pane label="题库管理" name="questions">
        <div style="margin-bottom: 15px;">
          <el-button type="primary" @click="openQuestionDialog()">添加题目</el-button>
          <el-button @click="showImport = true">批量导入</el-button>
          <el-input v-model="questionSearch.keyword" placeholder="搜索题目" style="width: 200px; margin-left: 10px;" />
          <el-select v-model="questionSearch.type" placeholder="题型" style="width: 120px; margin-left: 10px;" clearable>
            <el-option label="单选题" value="single" />
            <el-option label="多选题" value="multiple" />
            <el-option label="判断题" value="judge" />
            <el-option label="问答题" value="essay" />
            <el-option label="实操题" value="practical" />
          </el-select>
          <el-button type="primary" style="margin-left: 10px;" @click="loadQuestions">搜索</el-button>
        </div>

        <el-table :data="questions" border style="width: 100%">
          <el-table-column prop="id" label="ID" width="60" />
          <el-table-column prop="type" label="题型" width="100">
            <template #default="scope">{{ typeMap[scope.row.type] }}</template>
          </el-table-column>
          <el-table-column prop="title" label="题目" show-overflow-tooltip />
          <el-table-column prop="answer" label="答案" width="150" show-overflow-tooltip />
          <el-table-column prop="score" label="分值" width="80" />
          <el-table-column label="操作" width="150">
            <template #default="scope">
              <el-button size="small" @click="openQuestionDialog(scope.row)">编辑</el-button>
              <el-button size="small" type="danger" @click="deleteQuestion(scope.row.id)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>

        <el-pagination v-model:current-page="questionPage.pageNum" :page-size="questionPage.pageSize"
          :total="questionPage.total" layout="total, prev, pager, next" @current-change="loadQuestions"
          style="margin-top: 15px;" />
      </el-tab-pane>

      <!-- 考试管理 -->
      <el-tab-pane label="考试管理" name="exams">
        <div style="margin-bottom: 15px;">
          <el-button type="primary" @click="openExamDialog()">创建考试</el-button>
        </div>

        <el-table :data="exams" border style="width: 100%">
          <el-table-column prop="id" label="ID" width="60" />
          <el-table-column prop="title" label="考试名称" />
          <el-table-column prop="questionCount" label="题数" width="80" />
          <el-table-column prop="duration" label="时长(分)" width="100" />
          <el-table-column prop="totalScore" label="总分" width="80" />
          <el-table-column prop="passScore" label="通过分" width="80" />
          <el-table-column prop="status" label="状态" width="100">
            <template #default="scope">
              <el-tag :type="scope.row.status === 1 ? 'success' : 'info'">
                {{ scope.row.status === 1 ? '已发布' : '未发布' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="220">
            <template #default="scope">
              <el-button size="small" @click="viewExam(scope.row)">查看</el-button>
              <el-button size="small" type="primary" @click="publishExam(scope.row)">
                {{ scope.row.status === 1 ? '撤回' : '发布' }}
              </el-button>
              <el-button size="small" type="danger" @click="deleteExam(scope.row.id)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- 成绩管理 -->
      <el-tab-pane label="成绩管理" name="results">
        <div style="margin-bottom: 15px;">
          <el-select v-model="resultSearch.paperId" placeholder="选择考试" clearable style="width: 200px;">
            <el-option v-for="exam in allExams" :key="exam.id" :label="exam.title" :value="exam.id" />
          </el-select>
          <el-input v-model="resultSearch.userName" placeholder="考生姓名" style="width: 150px; margin-left: 10px;" />
          <el-button type="primary" style="margin-left: 10px;" @click="loadResults">查询</el-button>
          <el-button type="success" style="margin-left: 10px;" :loading="exporting" @click="exportAllResults">导出全部成绩</el-button>
        </div>

        <el-table :data="results" border style="width: 100%">
          <el-table-column prop="id" label="ID" width="60" />
          <el-table-column prop="paperTitle" label="考试名称" />
          <el-table-column prop="userName" label="考生" />
          <el-table-column prop="score" label="得分" width="100" />
          <el-table-column prop="startTime" label="考试时间" />
          <el-table-column label="操作" width="100">
            <template #default="scope">
              <el-button size="small" @click="viewResult(scope.row.id)">查看</el-button>
            </template>
          </el-table-column>
        </el-table>

        <el-pagination v-model:current-page="resultPage.pageNum" :page-size="resultPage.pageSize"
          :total="resultPage.total" layout="total, prev, pager, next" @current-change="loadResults"
          style="margin-top: 15px;" />
      </el-tab-pane>

      <!-- 账号管理（原考官账号） -->
      <el-tab-pane label="账号管理" name="accounts">
        <div style="margin-bottom: 15px;">
          <el-input v-model="accountSearch.keyword" placeholder="搜索姓名 / 编号 / 身份" style="width: 240px;" />
          <el-button type="primary" style="margin-left: 10px;" @click="loadAccounts">搜索</el-button>
          <el-button style="margin-left: 10px;" @click="accountSearch.keyword = ''; loadAccounts()">重置</el-button>
          <el-button type="success" style="margin-left: 10px;" @click="openAccountDialog()">新增账号</el-button>
          <input type="file" accept=".xlsx,.xls" ref="accountFileInput" style="display:none" @change="handleAccountImport" />
          <el-button style="margin-left: 10px;" :loading="accountImporting" @click="$refs.accountFileInput.click()">批量导入</el-button>
        </div>
        <el-table :data="accounts" border>
          <el-table-column prop="id" label="ID" width="70" />
          <el-table-column prop="name" label="姓名" />
          <el-table-column prop="code" label="编号/工号" />
          <el-table-column prop="type" label="类型" width="100">
            <template #default="scope">{{ typeLabel(scope.row.type) }}</template>
          </el-table-column>
          <el-table-column prop="identity" label="身份 / 岗位" />
          <el-table-column label="考官分数" width="100">
            <template #default="scope">
              <span v-if="scope.row.type === 'examiner'">{{ Number(scope.row.examinerScore ?? scope.row.score ?? 10) }} / 10</span>
              <span v-else style="color: #999;">-</span>
            </template>
          </el-table-column>
          <el-table-column prop="createTime" label="创建时间" />
          <el-table-column label="操作" width="220">
            <template #default="scope">
              <el-button size="small" @click="openAccountDialog(scope.row)">编辑</el-button>
              <el-button v-if="scope.row.type === 'examiner'" size="small" type="warning" @click="openExaminerScoreDialog(scope.row)">扣分</el-button>
              <el-button size="small" type="danger" @click="deleteAccount(scope.row.id)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination v-model:current-page="accountPage.pageNum" :page-size="accountPage.pageSize"
          :total="accountPage.total" layout="total, prev, pager, next" @current-change="loadAccounts"
          style="margin-top: 15px;" />
      </el-tab-pane>

      <!-- 证书管理 -->
      <el-tab-pane label="证书管理" name="certs">
        <div style="margin-bottom: 15px;">
          <el-input v-model="certSearch.keyword" placeholder="搜索编码 / 姓名 / 考试" style="width: 260px;" />
          <el-select v-model="certSearch.status" placeholder="状态" clearable style="width: 120px; margin-left: 10px;">
            <el-option label="启用" :value="1" />
            <el-option label="停用" :value="2" />
          </el-select>
          <el-select v-model="certSearch.usedToday" placeholder="今日使用" clearable style="width: 130px; margin-left: 10px;">
            <el-option label="已使用" :value="1" />
            <el-option label="未使用" :value="0" />
          </el-select>
          <el-button type="primary" style="margin-left: 10px;" @click="loadCerts">查询</el-button>
          <el-button style="margin-left: 10px;" @click="certSearch.keyword = ''; certSearch.status = null; certSearch.usedToday = null; loadCerts()">重置</el-button>
        </div>
        <div style="margin-bottom: 12px; display: flex; align-items: center; gap: 12px;">
          <span style="font-size: 13px; color: #666;">使用进度</span>
          <el-progress
            :percentage="certStats.usedPercent"
            :stroke-width="16"
            style="flex: 1;"
          />
          <span style="font-size: 13px; color: #666; white-space: nowrap;">{{ certStats.usedCount }} / {{ certStats.totalCount }}</span>
        </div>
        <el-table :data="certs" border>
          <el-table-column prop="certCode" label="证书编码" width="200" />
          <el-table-column prop="userName" label="考生" width="120" />
          <el-table-column prop="paperTitle" label="考试" show-overflow-tooltip />
          <el-table-column label="证书分数" width="100">
            <template #default="scope">{{ Number(scope.row.certificateScore ?? scope.row.score ?? 10) }} / 10</template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="90">
            <template #default="scope">
              <el-tag :type="scope.row.status === 1 ? 'success' : 'warning'">
                {{ scope.row.status === 1 ? '启用' : '停用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="usedToday" label="今日使用" width="90">
            <template #default="scope">
              <el-tag :type="scope.row.usedToday === 1 ? 'warning' : 'info'">
                {{ scope.row.usedToday === 1 ? '已使用' : '未使用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="createTime" label="生成时间" width="160" />
          <el-table-column prop="lastUsedTime" label="最近使用" width="160" />
          <el-table-column label="操作" width="280">
            <template #default="scope">
              <el-button size="small" @click="showCertQr(scope.row)">二维码</el-button>
              <el-button v-if="scope.row.status === 1" size="small" type="warning" @click="suspendCert(scope.row)">停用</el-button>
              <el-button v-if="scope.row.status === 1" size="small" type="danger" @click="revokeCert(scope.row)">注销</el-button>
              <el-button v-if="scope.row.status === 2" size="small" type="success" @click="enableCert(scope.row)">启用</el-button>
              <el-button v-if="scope.row.status === 2" size="small" type="danger" @click="revokeCert(scope.row)">注销</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination v-model:current-page="certPage.pageNum" :page-size="certPage.pageSize"
          :total="certPage.total" layout="total, prev, pager, next" @current-change="loadCerts"
          style="margin-top: 15px;" />
      </el-tab-pane>
    </el-tabs>

    <!-- 题目弹窗 -->
    <el-dialog v-model="questionDialog.visible" :title="questionDialog.isEdit ? '编辑题目' : '添加题目'" width="600px">
      <el-form :model="questionForm" label-width="80px">
        <el-form-item label="题型">
          <el-select v-model="questionForm.type" placeholder="选择题型">
            <el-option label="单选题" value="single" />
            <el-option label="多选题" value="multiple" />
            <el-option label="判断题" value="judge" />
            <el-option label="问答题" value="essay" />
            <el-option label="实操题" value="practical" />
          </el-select>
        </el-form-item>
        <el-form-item label="题目">
          <el-input v-model="questionForm.title" type="textarea" rows="3" />
        </el-form-item>
        <el-form-item v-if="questionForm.type === 'single' || questionForm.type === 'multiple'" label="选项">
          <div v-for="(opt, i) in questionForm.optionList" :key="i" style="display: flex; gap: 8px; margin-bottom: 8px;">
            <el-input v-model="questionForm.optionList[i]" :placeholder="'选项' + String.fromCharCode(65 + i)" />
            <el-button v-if="questionForm.optionList.length > 2" type="danger" size="small" @click="removeOption(i)">删除</el-button>
          </div>
          <el-button size="small" @click="addOption">添加选项</el-button>
        </el-form-item>
        <el-form-item label="正确答案">
          <el-input v-if="questionForm.type === 'essay'" v-model="questionForm.answer" type="textarea" rows="2" placeholder="问答题答案（可选）" />
          <el-input v-else v-model="questionForm.answer" placeholder="如：A 或 AB 或对" />
        </el-form-item>
        <el-form-item label="分值">
          <el-input-number v-model="questionForm.score" :min="1" :max="100" />
        </el-form-item>
        <el-form-item label="分类">
          <el-input v-model="questionForm.category" placeholder="分类标签（可选）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="questionDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="saveQuestion">确定</el-button>
      </template>
    </el-dialog>

    <!-- 创建考试弹窗 -->
    <el-dialog v-model="examDialog.visible" title="创建考试" width="700px">
      <el-form :model="examForm" label-width="100px">
        <el-form-item label="考试名称">
          <el-input v-model="examForm.title" />
        </el-form-item>
          <el-form-item label="考试时长">
            <el-input-number v-model="examForm.duration" :min="1" :max="300" /> 分钟
          </el-form-item>
          <el-form-item label="通过分数">
            <el-input-number v-model="examForm.passScore" :min="0" :max="1000" /> 分
          </el-form-item>
        <el-tabs v-model="examForm.mode">
          <el-tab-pane label="手动选题" name="manual">
            <el-table :data="allQuestions" border height="300" @selection-change="handleSelectionChange">
              <el-table-column type="selection" width="55" />
              <el-table-column prop="type" label="题型" width="100">
                <template #default="scope">{{ typeMap[scope.row.type] }}</template>
              </el-table-column>
              <el-table-column prop="title" label="题目" show-overflow-tooltip />
              <el-table-column prop="score" label="分值" width="80" />
            </el-table>
            <el-pagination v-model:current-page="qSelectPage.pageNum" :page-size="qSelectPage.pageSize"
              :total="qSelectPage.total" layout="prev, pager, next" @current-change="loadAllQuestions"
              style="margin-top: 10px;" />
          </el-tab-pane>
          <el-tab-pane label="随机抽题" name="random">
            <el-form-item label="单选题数量">
              <el-input-number v-model="examForm.randomCounts.single" :min="0" :max="50" />
            </el-form-item>
            <el-form-item label="多选题数量">
              <el-input-number v-model="examForm.randomCounts.multiple" :min="0" :max="50" />
            </el-form-item>
            <el-form-item label="判断题数量">
              <el-input-number v-model="examForm.randomCounts.judge" :min="0" :max="50" />
            </el-form-item>
            <el-form-item label="问答题数量">
              <el-input-number v-model="examForm.randomCounts.essay" :min="0" :max="50" />
            </el-form-item>
            <el-form-item label="实操题数量">
              <el-input-number v-model="examForm.randomCounts.practical" :min="0" :max="50" />
            </el-form-item>
          </el-tab-pane>
        </el-tabs>
      </el-form>
      <template #footer>
        <el-button @click="examDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="saveExam">创建</el-button>
      </template>
    </el-dialog>

    <!-- 批量导入弹窗 -->
    <el-dialog v-model="showImport" title="批量导入题目" width="500px">
      <el-tabs v-model="importType">
        <el-tab-pane label="JSON导入" name="json">
          <el-input v-model="importJson" type="textarea" rows="10"
            placeholder='[{&quot;type&quot;:&quot;single&quot;,&quot;title&quot;:&quot;题目&quot;,&quot;options&quot;:[&quot;A&quot;,&quot;B&quot;,&quot;C&quot;,&quot;D&quot;],&quot;answer&quot;:&quot;A&quot;,&quot;score&quot;:10}]' />
        </el-tab-pane>
        <el-tab-pane label="Excel导入" name="excel">
          <el-button type="primary" size="small" @click="downloadTemplate" style="margin-bottom: 10px;">下载导入模板</el-button>
          <input type="file" accept=".xlsx,.xls,.csv" @change="handleFileImport" />
          <p style="color: #999; margin-top: 10px;">请上传包含 type, title, options, answer, score 列的Excel文件</p>
        </el-tab-pane>
      </el-tabs>
      <template #footer>
        <el-button @click="showImport = false">取消</el-button>
        <el-button type="primary" @click="confirmImport">导入</el-button>
      </template>
    </el-dialog>

    <!-- 成绩详情弹窗 -->
    <el-dialog v-model="resultDialog.visible" title="成绩详情" width="700px">
      <div v-if="resultDialog.data">
        <p><strong>考生：</strong>{{ resultDialog.data.record?.userName }}</p>
        <p><strong>考试：</strong>{{ resultDialog.data.record?.paperTitle }}</p>
        <p><strong>得分：</strong>{{ resultDialog.data.record?.score }} 分</p>
        <p v-if="resultDialog.data.record?.examinerName"><strong>监考考官：</strong>{{ resultDialog.data.record.examinerName }}</p>
        <el-divider />
        <div v-for="(ans, i) in resultDialog.data.answers" :key="i" style="margin-bottom: 12px; padding: 10px; background: #f5f7fa; border-radius: 6px;">
          <div><strong>{{ i + 1 }}. </strong>{{ ans.title }}（{{ typeMap[ans.type] || ans.question_type }}）</div>
          <div>考生答案：{{ ans.user_answer || '未作答' }}</div>
          <div v-if="ans.question_type !== 'essay'">
            <span>得分：{{ ans.score }} 分</span>
          </div>
          <div v-else style="margin-top: 6px;">
            <el-tag v-if="ans.is_correct !== null" type="success" size="small">已评分 {{ ans.score }} 分</el-tag>
            <div v-else style="display: flex; align-items: center; gap: 10px;">
              <el-tag type="warning" size="small">待评分</el-tag>
              <el-input-number v-model="ans._gradeScore" :min="0" :max="100" size="small" style="width: 120px;" placeholder="输入分数" />
              <el-button type="primary" size="small" @click="saveEssayScore(ans)">保存分数</el-button>
            </div>
          </div>
        </div>
        <div v-for="item in (resultDialog.data.practicals || [])" :key="item.id" style="margin-bottom: 12px; padding: 10px; background: #fff7ed; border-radius: 6px;">
          <div><strong>实操题：</strong>{{ item.questionTitle }}</div>
          <div style="margin-top: 6px;">状态：{{ item.status === 'completed' ? '已完成' : '待完成' }}</div>
          <div v-if="item.photos" style="display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap;">
            <img v-for="url in item.photos.split(';').filter(Boolean)" :key="url" :src="url" style="width: 80px; height: 80px; object-fit: cover; border-radius: 4px;" />
          </div>
          <div style="display: flex; align-items: center; gap: 8px; margin-top: 8px;">
            <span>分数：</span>
            <el-input-number v-model="item._editScore" :min="0" :max="item.questionScore || 100" size="small" />
            <el-button size="small" type="primary" @click="savePracticalScore(item)">保存分数</el-button>
          </div>
        </div>
      </div>
    </el-dialog>

    <!-- 账号弹窗 -->
    <el-dialog v-model="accountDialog.visible" :title="accountDialog.isEdit ? '编辑账号' : '新增账号'" width="450px">
      <el-form :model="accountForm" label-width="90px">
        <el-form-item label="姓名"><el-input v-model="accountForm.name" /></el-form-item>
        <el-form-item label="编号/工号"><el-input v-model="accountForm.code" /></el-form-item>
        <el-form-item label="类型">
          <el-select v-model="accountForm.type" style="width: 100%;">
            <el-option label="考生" value="student" />
            <el-option label="考官" value="examiner" />
            <el-option label="管理员" value="admin" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="accountForm.type === 'examiner'" label="初始分数">
          <el-input-number v-model="accountForm.score" :min="0" :max="10" :step="1" controls-position="right" />
          <span style="margin-left: 8px; color: #999;">10 分制</span>
        </el-form-item>
        <el-form-item label="身份/岗位"><el-input v-model="accountForm.identity" placeholder="请输入身份/岗位" /></el-form-item>
        <el-form-item label="密码"><el-input v-model="accountForm.password" type="password" show-password placeholder="编辑时留空表示不修改" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="accountDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="saveAccount">保存</el-button>
      </template>
    </el-dialog>

    <!-- 考官扣分弹窗 -->
    <el-dialog v-model="examinerScoreDialog.visible" title="考官扣分" width="420px">
      <div v-if="examinerScoreDialog.row" style="margin-bottom: 16px; color: #606266;">
        考官：<strong>{{ examinerScoreDialog.row.name }}</strong>
        <span style="margin-left: 18px;">当前分数：<strong>{{ Number(examinerScoreDialog.row.examinerScore ?? examinerScoreDialog.row.score ?? 10) }} / 10</strong></span>
      </div>
      <el-form label-width="90px">
        <el-form-item label="扣分分值">
          <el-input-number v-model="examinerScoreDialog.deductScore" :min="1" :max="10" :step="1" controls-position="right" />
          <span style="margin-left: 8px; color: #999;">扣分后最低为 0 分</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="examinerScoreDialog.visible = false">取消</el-button>
        <el-button type="warning" :loading="examinerScoreDialog.submitting" @click="deductExaminerScore">确认扣分</el-button>
      </template>
    </el-dialog>

    <!-- 证书二维码弹窗 -->
    <el-dialog v-model="certQrDialog.visible" title="证书条形码" width="560px">
      <div v-if="certQrDialog.url" style="text-align: center;">
        <img :src="certQrDialog.url" style="width: 100%; height: auto; max-height: 120px;" />
        <p style="margin-top: 10px; font-weight: bold; word-break: break-all;">{{ certQrDialog.code }}</p>
        <p style="color: #999;">状态：{{ certQrDialog.status === 1 ? '启用' : '禁用' }}</p>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import axios from 'axios'
import JsBarcode from 'jsbarcode'

const activeTab = ref('questions');
const typeMap = { single: '单选题', multiple: '多选题', judge: '判断题', essay: '问答题', practical: '实操题' };
const typeLabel = (t) => ({ student: '考生', examiner: '考官', admin: '管理员' }[t] || t || '');

// 题库
const questions = ref([]);
const questionSearch = reactive({ type: '', keyword: '' });
const questionPage = reactive({ pageNum: 1, pageSize: 20, total: 0 });

// 考试
const exams = ref([]);
const allExams = ref([]);
const accounts = ref([]);

// 成绩
const results = ref([]);
const resultSearch = reactive({ paperId: null, userName: '' });
const resultPage = reactive({ pageNum: 1, pageSize: 20, total: 0 });

// 导出
const exporting = ref(false);

// 弹窗
const questionDialog = reactive({ visible: false, isEdit: false });
const questionForm = reactive({ id: null, type: 'single', title: '', options: '', answer: '', score: 10, category: '', optionList: ['', '', '', ''] });
const examDialog = reactive({ visible: false });
const examForm = reactive({ title: '', duration: 60, passScore: 60, mode: 'manual', questionIds: [], randomCounts: { single: 5, multiple: 3, judge: 5, essay: 2, practical: 0 } });
const showImport = ref(false);
const importType = ref('json');
const importJson = ref('');
const resultDialog = reactive({ visible: false, data: null });
const accountDialog = reactive({ visible: false, isEdit: false });
const accountForm = reactive({ id: null, name: '', code: '', type: 'student', identity: '', password: '', score: 10 });
const examinerScoreDialog = reactive({ visible: false, row: null, deductScore: 1, submitting: false });

// 账号管理
const accountSearch = reactive({ keyword: '' });
const accountPage = reactive({ pageNum: 1, pageSize: 20, total: 0 });
const accountImporting = ref(false);

// 证书管理
const certs = ref([]);
const certSearch = reactive({ keyword: '', status: null, usedToday: null });
const certPage = reactive({ pageNum: 1, pageSize: 20, total: 0 });
const certQrDialog = reactive({ visible: false, url: '', code: '', status: 1 });
const certStats = reactive({ totalCount: 0, usedCount: 0, usedPercent: 0 });

// 选题弹窗内题目列表
const allQuestions = ref([]);
const qSelectPage = reactive({ pageNum: 1, pageSize: 50, total: 0 });

onMounted(() => {
  loadQuestions();
  loadExams();
  loadResults();
  loadAllQuestions();
  loadAccounts();
  loadCerts();
});

const loadQuestions = async () => {
  const res = await axios.post('/api/exam/question/list', {
    type: questionSearch.type,
    keyword: questionSearch.keyword,
    pageNum: questionPage.pageNum,
    pageSize: questionPage.pageSize
  });
  if (res.data.code === 200) {
    questions.value = res.data.data;
    questionPage.total = res.data.count;
  }
};

const loadAccounts = async () => {
  const res = await axios.post('/api/exam/account/list', {
    keyword: accountSearch.keyword,
    pageNum: accountPage.pageNum,
    pageSize: accountPage.pageSize
  });
  if (res.data.code === 200) {
    accounts.value = res.data.data || [];
    accountPage.total = res.data.count;
  }
};

const openAccountDialog = (row) => {
  accountDialog.isEdit = !!row;
  Object.assign(accountForm, row ? {
    id: row.id,
    name: row.name,
    code: row.code || '',
    type: row.type || 'student',
    identity: row.identity || '',
    password: '',
    // 兼容后端返回 examinerScore / score 两种字段名
    score: row.examinerScore ?? row.score ?? 10
  } : {
    id: null,
    name: '',
    code: '',
    type: 'student',
    identity: '',
    password: '',
    score: 10
  });
  accountDialog.visible = true;
};

const saveAccount = async () => {
  if (!accountForm.name || (!accountDialog.isEdit && !accountForm.password)) {
    ElMessage.warning('新增时请填写姓名和密码');
    return;
  }
  const url = accountDialog.isEdit ? '/api/exam/account/update' : '/api/exam/account/add';
  const payload = {
    ...accountForm,
    // 只对考官提交分数；后端也兼容旧的 score 字段
    examinerScore: accountForm.type === 'examiner' ? Number(accountForm.score ?? 10) : null
  };
  const res = await axios.post(url, payload);
  if (res.data.code === 200) {
    ElMessage.success(res.data.message);
    accountDialog.visible = false;
    loadAccounts();
  } else ElMessage.error(res.data.message || '保存失败');
};

const openExaminerScoreDialog = (row) => {
  examinerScoreDialog.row = row;
  examinerScoreDialog.deductScore = 1;
  examinerScoreDialog.submitting = false;
  examinerScoreDialog.visible = true;
};

const deductExaminerScore = async () => {
  const row = examinerScoreDialog.row;
  const deductScore = Number(examinerScoreDialog.deductScore);
  const currentScore = Number(row?.examinerScore ?? row?.score ?? 10);
  if (!row || !Number.isFinite(deductScore) || deductScore <= 0) {
    ElMessage.warning('请输入大于 0 的扣分值');
    return;
  }
  if (deductScore > currentScore) {
    ElMessage.warning(`扣分不能超过当前分数 ${currentScore} 分`);
    return;
  }
  try {
    examinerScoreDialog.submitting = true;
    const res = await axios.post('/api/exam/account/deductScore', {
      id: row.id,
      deductScore
    });
    if (res.data.code === 200) {
      ElMessage.success(res.data.message || '扣分成功');
      examinerScoreDialog.visible = false;
      loadAccounts();
    } else {
      ElMessage.error(res.data.message || '扣分失败');
    }
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || e?.message || '扣分失败');
  } finally {
    examinerScoreDialog.submitting = false;
  }
};

const deleteAccount = async (id) => {
  await ElMessageBox.confirm('确定删除该账号？', '提示');
  const res = await axios.post('/api/exam/account/delete', { id });
  if (res.data.code === 200) {
    ElMessage.success('删除成功');
    loadAccounts();
  }
};

const handleAccountImport = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  accountImporting.value = true;
  try {
    const XLSX = await import('xlsx');
    const reader = new FileReader();
    const data = await new Promise((resolve) => {
      reader.onload = (ev) => resolve(ev.target.result);
      reader.readAsBinaryString(file);
    });
    const workbook = XLSX.read(data, { type: 'binary' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
    // 第一行是表头"姓名"，提取后面的名字列
    const names = rows.slice(1).map(r => String(r[0] || '').trim()).filter(Boolean);
    if (names.length === 0) { ElMessage.warning('未解析到姓名数据'); return; }
    const res = await axios.post('/api/exam/account/batchAdd', { names });
    if (res.data.code === 200) {
      ElMessage.success(res.data.message);
      loadAccounts();
    } else {
      ElMessage.error(res.data.message);
    }
  } catch (err) {
    ElMessage.error('导入失败：' + (err.message || ''));
  } finally {
    accountImporting.value = false;
    e.target.value = '';
  }
};

const loadCerts = async () => {
  const res = await axios.post('/api/exam/cert/list', {
    keyword: certSearch.keyword,
    status: certSearch.status,
    usedToday: certSearch.usedToday,
    pageNum: certPage.pageNum,
    pageSize: certPage.pageSize
  });
  if (res.data.code === 200) {
    certs.value = res.data.data || [];
    certPage.total = res.data.count;
    certStats.totalCount = res.data.totalCount || 0;
    certStats.usedCount = res.data.usedCount || 0;
    certStats.usedPercent = certStats.totalCount > 0
      ? Math.round(certStats.usedCount / certStats.totalCount * 100)
      : 0;
  }
};

const showCertQr = (row) => {
  const canvas = document.createElement('canvas');
  JsBarcode(canvas, row.certCode, {
    format: 'CODE128',
    width: 2,
    height: 60,
    displayValue: true,
    fontSize: 14,
    textMargin: 4
  });
  certQrDialog.url = canvas.toDataURL('image/png');
  certQrDialog.code = row.certCode;
  certQrDialog.status = row.status;
  certQrDialog.visible = true;
};

const suspendCert = async (row) => {
  await ElMessageBox.confirm(`确定停用证书 ${row.certCode}？`, '提示');
  const res = await axios.post('/api/exam/cert/suspend', { id: row.id });
  if (res.data.code === 200) {
    ElMessage.success('证书已停用');
    loadCerts();
  } else {
    ElMessage.error(res.data.message || '操作失败');
  }
};

const revokeCert = async (row) => {
  await ElMessageBox.confirm(`确定注销证书 ${row.certCode}？`, '提示');
  const res = await axios.post('/api/exam/cert/revoke', { id: row.id });
  if (res.data.code === 200) {
    ElMessage.success('证书已注销');
    loadCerts();
  } else {
    ElMessage.error(res.data.message || '操作失败');
  }
};

const enableCert = async (row) => {
  const res = await axios.post('/api/exam/cert/enable', { id: row.id });
  if (res.data.code === 200) {
    ElMessage.success('证书已启用');
    loadCerts();
  } else {
    ElMessage.error(res.data.message || '操作失败');
  }
};

const loadExams = async () => {
  const res = await axios.post('/api/exam/paper/list', { pageNum: 1, pageSize: 100 });
  if (res.data.code === 200) {
    exams.value = res.data.data;
    allExams.value = res.data.data;
  }
};

const loadResults = async () => {
  const res = await axios.post('/api/exam/record/list', {
    paperId: resultSearch.paperId,
    userName: resultSearch.userName,
    pageNum: resultPage.pageNum,
    pageSize: resultPage.pageSize
  });
  if (res.data.code === 200) {
    results.value = res.data.data;
    resultPage.total = res.data.count;
  }
};

const loadAllQuestions = async () => {
  const res = await axios.post('/api/exam/question/list', {
    pageNum: qSelectPage.pageNum,
    pageSize: qSelectPage.pageSize
  });
  if (res.data.code === 200) {
    allQuestions.value = res.data.data;
    qSelectPage.total = res.data.count;
  }
};

const openQuestionDialog = (row) => {
  if (row) {
    questionDialog.isEdit = true;
    Object.assign(questionForm, row);
    try {
      questionForm.optionList = JSON.parse(row.options || '[]');
      if (questionForm.optionList.length < 2) questionForm.optionList = ['', '', '', ''];
    } catch {
      questionForm.optionList = ['', '', '', ''];
    }
  } else {
    questionDialog.isEdit = false;
    Object.assign(questionForm, { id: null, type: 'single', title: '', options: '', answer: '', score: 10, category: '', optionList: ['', '', '', ''] });
  }
  questionDialog.visible = true;
};

const addOption = () => questionForm.optionList.push('');
const removeOption = (i) => questionForm.optionList.splice(i, 1);

const saveQuestion = async () => {
  const payload = { ...questionForm };
  if (questionForm.type === 'single' || questionForm.type === 'multiple') {
    payload.options = JSON.stringify(questionForm.optionList.filter(o => o.trim()));
  }
  delete payload.optionList;
  const url = questionDialog.isEdit ? '/api/exam/question/update' : '/api/exam/question/add';
  const res = await axios.post(url, payload);
  if (res.data.code === 200) {
    ElMessage.success(res.data.message);
    questionDialog.visible = false;
    loadQuestions();
  } else {
    ElMessage.error(res.data.message);
  }
};

const deleteQuestion = async (id) => {
  await ElMessageBox.confirm('确定删除该题目？', '提示');
  const res = await axios.post('/api/exam/question/delete', { id });
  if (res.data.code === 200) {
    ElMessage.success('删除成功');
    loadQuestions();
  }
};

const openExamDialog = () => {
  Object.assign(examForm, { title: '', duration: 60, passScore: 60, mode: 'manual', questionIds: [], randomCounts: { single: 5, multiple: 3, judge: 5, essay: 2, practical: 0 } });
  examDialog.visible = true;
  loadAllQuestions();
};

const handleSelectionChange = (selection) => {
  examForm.questionIds = selection.map(s => s.id);
};

const saveExam = async () => {
  if (!examForm.title) {
    ElMessage.warning('请输入考试名称');
    return;
  }
  let res;
  if (examForm.mode === 'manual') {
    if (examForm.questionIds.length === 0) {
      ElMessage.warning('请选择题目');
      return;
    }
    res = await axios.post('/api/exam/paper/add', {
      title: examForm.title,
      duration: examForm.duration,
      passScore: examForm.passScore,
      questionIds: examForm.questionIds
    });
  } else {
    res = await axios.post('/api/exam/paper/random', {
      title: examForm.title,
      duration: examForm.duration,
      passScore: examForm.passScore,
      counts: examForm.randomCounts
    });
  }
  if (res.data.code === 200) {
    ElMessage.success('创建成功');
    examDialog.visible = false;
    loadExams();
  } else {
    ElMessage.error(res.data.message);
  }
};

const publishExam = async (row) => {
  const newStatus = row.status === 1 ? 0 : 1;
  const res = await axios.post('/api/exam/paper/publish', { id: row.id, status: newStatus });
  if (res.data.code === 200) {
    ElMessage.success(res.data.message);
    loadExams();
  }
};

const deleteExam = async (id) => {
  await ElMessageBox.confirm('确定删除该考试？', '提示');
  const res = await axios.post('/api/exam/paper/delete', { id });
  if (res.data.code === 200) {
    ElMessage.success('删除成功');
    loadExams();
  }
};

const viewExam = async (row) => {
  const res = await axios.post('/api/exam/paper/detail', { id: row.id });
  if (res.data.code === 200) {
    const data = res.data.data;
    let msg = `考试名称：${data.paper.title}\n时长：${data.paper.duration}分钟\n总分：${data.paper.totalScore}分\n通过分：${data.paper.passScore}分\n题目数：${data.questions.length}\n\n`;
    data.questions.forEach((q, i) => {
      msg += `${i + 1}. [${typeMap[q.type] || q.type}] ${q.title}\n`;
    });
    ElMessageBox.alert(msg, '试卷详情', { confirmButtonText: '关闭' });
  }
};

const viewResult = async (id) => {
  const res = await axios.post('/api/exam/record/detail', { id });
  if (res.data.code === 200) {
    (res.data.data.practicals || []).forEach(item => { item._editScore = item.score; });
    resultDialog.data = res.data.data;
    resultDialog.visible = true;
  }
};

const saveEssayScore = async (ans) => {
  const score = ans._gradeScore;
  if (score === undefined || score === null || score === '') {
    ElMessage.warning('请输入分数');
    return;
  }
  const res = await axios.post('/api/exam/record/gradeEssay', {
    answerId: ans.id,
    recordId: resultDialog.data.record.id,
    score: score
  });
  if (res.data.code === 200) {
    ElMessage.success('评分成功，总分已更新');
    viewResult(resultDialog.data.record.id);
  } else {
    ElMessage.error(res.data.message || '评分失败');
  }
};

const savePracticalScore = async (item) => {
  const score = item._editScore ?? item.score;
  const res = await axios.post('/api/exam/examiner/practical/score', {
    practicalId: item.id,
    score
  });
  if (res.data.code === 200) {
    ElMessage.success('实操分数已更新');
    viewResult(resultDialog.data.record.id);
  } else {
    ElMessage.error(res.data.message || '保存失败');
  }
};

const confirmImport = async () => {
  if (importType.value === 'json') {
    try {
      const list = JSON.parse(importJson.value);
      const res = await axios.post('/api/exam/question/batchAdd', list);
      if (res.data.code === 200) {
        ElMessage.success(res.data.message);
        showImport.value = false;
        loadQuestions();
      }
    } catch {
      ElMessage.error('JSON格式错误');
    }
  } else {
    ElMessage.info('Excel导入请使用前端解析后调用批量添加接口');
  }
};

const downloadTemplate = async () => {
  const XLSX = await import('xlsx');
  const data = [
    { type: 'single', title: '示例单选题：1+1=?', options: '["1","2","3","4"]', answer: 'B', score: 10, category: '数学' },
    { type: 'multiple', title: '示例多选题：哪些是偶数？', options: '["1","2","3","4"]', answer: 'BD', score: 10, category: '数学' },
    { type: 'judge', title: '示例判断题：地球是圆的', options: '', answer: '对', score: 10, category: '常识' },
    { type: 'essay', title: '示例问答题：简述你的观点', options: '', answer: '参考答案', score: 20, category: '综合' }
  ];
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '题目导入模板');
  XLSX.writeFile(wb, '题目导入模板.xlsx');
};

const exportAllResults = async () => {
  exporting.value = true;
  try {
    const res = await axios.post('/api/exam/record/list', {
      paperId: null,
      userName: '',
      pageNum: 1,
      pageSize: 99999
    });
    if (res.data.code !== 200 || !res.data.data?.length) {
      ElMessage.warning('暂无成绩数据');
      return;
    }
    const XLSX = await import('xlsx');
    const rows = res.data.data.map((r, index) => ({
      '序号': index + 1,
      '考生姓名': r.userName || '',
      '考试名称': r.paperTitle || '',
      '得分': r.score ?? '',
      '考试时间': r.startTime || '',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [
      { wch: 6 }, { wch: 14 }, { wch: 24 }, { wch: 8 },
      { wch: 20 }, { wch: 12 }, { wch: 10 }
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '考试成绩');
    const now = new Date();
    const dateStr = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}`;
    XLSX.writeFile(wb, `考试成绩_${dateStr}.xlsx`);
    ElMessage.success(`已导出 ${rows.length} 条成绩`);
  } catch (e) {
    ElMessage.error('导出失败：' + (e.message || e));
  } finally {
    exporting.value = false;
  }
};

const handleFileImport = (e) => {  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (ev) => {
    const data = ev.target.result;
    const XLSX = await import('xlsx');
    const workbook = XLSX.read(data, { type: 'binary' });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const jsonData = XLSX.utils.sheet_to_json(firstSheet);
    const list = jsonData.map(row => ({
      type: row.type || 'single',
      title: row.title || '',
      options: row.options || '',
      answer: String(row.answer || ''),
      score: row.score || 10,
      category: row.category || ''
    }));
    const res = await axios.post('/api/exam/question/batchAdd', list);
    if (res.data.code === 200) {
      ElMessage.success(res.data.message);
      showImport.value = false;
      loadQuestions();
    }
  };
  reader.readAsBinaryString(file);
};
</script>
