<template>
  <div>
    <el-card class="list-query peer-query" shadow="hover">
      <el-form  inline label-width="60px">
        <el-form-item :label="T('GroupMember')">
          <el-select v-model="listQuery.group_id" clearable>
            <el-option
                v-for="item in groupListRes.list"
                :key="item.id"
                :label="item.name"
                :value="item.id"
            ></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="ID">
          <el-input v-model="listQuery.id" clearable/>
        </el-form-item>
        <el-form-item :label="T('Hostname')">
          <el-input v-model="listQuery.hostname" clearable/>
        </el-form-item>
        <el-form-item :label="T('LastOnlineTime')" label-width="100px">
          <el-select v-model="listQuery.time_ago" clearable>
            <el-option
                v-for="item in timeFilters"
                :key="item.value"
                :label="item.text"
                :value="item.value"
                :disabled="item.value === 0"
            ></el-option>
          </el-select>
        </el-form-item>
        <el-form-item :label="T('Username')">
          <el-input v-model="listQuery.username" clearable/>
        </el-form-item>
        <el-form-item label="IP">
          <el-input v-model="listQuery.ip" clearable/>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handlerQuery">{{ T('Filter') }}</el-button>
          <el-button type="danger" @click="toAdd">{{ T('Add') }}</el-button>
          <el-button type="success" @click="toExport">{{ T('Export') }}</el-button>
          <el-popover :visible="showImport" placement="bottom" :width="600">
            <el-upload
                class="upload-demo"
                drag
                accept=".csv"
                :before-upload="parseCsv"
            >
              <el-icon class="el-icon--upload">
                <upload-filled/>
              </el-icon>
              <div class="el-upload__text">
                {{ T('Drop file here or click to upload') }}
              </div>
              <template #tip>
                <div class="el-upload__tip">
                  {{ T('Please upload csv file') }} <br>
                  {{ T('Columns') }}: <span style="font-weight: bold;font-size: 15px">id,cpu,hostname,memory,os,username,uuid,version,group_id</span>
                  <br>
                  <span>{{ T('You can reference export file') }}</span>
                </div>
              </template>
            </el-upload>
            <el-button @click="showImport=false" type="primary">{{ T('Cancel') }}</el-button>
            <template #reference>
              <el-button @click="showImport=true" type="danger" :icon="ArrowDown">{{ T('Import') }}</el-button>
            </template>
          </el-popover>
          <el-button type="danger" @click="toBatchDelete">{{ T('BatchDelete') }}</el-button>
          <el-button type="primary" @click="toBatchAddToAB">{{ T('BatchAddToAB') }}</el-button>
        </el-form-item>
      </el-form>
    </el-card>
    <el-card class="list-body" shadow="hover">
      <div v-if="!isMobile" style="text-align: right; margin-bottom: 10px">
        <el-button :icon="Setting" @click="showColumnSetting"></el-button>
      </div>

      <!-- narrow screen: one card per device instead of the wide table -->
      <div v-if="isMobile" class="peer-cards" v-loading="listRes.loading">
        <el-empty v-if="!listRes.list?.length && !listRes.loading" :image-size="70"/>
        <div v-for="row in listRes.list" :key="row.row_id || row.id" class="peer-card">
          <div class="peer-card-head">
            <el-checkbox :model-value="isSelected(row)" @change="(v) => toggleSelection(row, v)"/>
            <span class="dot" :class="{green: isOnline(row), red: !isOnline(row)}"></span>
            <span class="peer-card-name">{{ row.alias || row.hostname || row.id }}</span>
            <el-tag size="small" :type="isOnline(row) ? 'success' : 'info'">
              {{ isOnline(row) ? T('Online') : T('Offline') }}
            </el-tag>
          </div>
          <div class="peer-card-sub">
            <span v-if="row.alias && row.hostname">{{ row.hostname }}</span>
            <el-tag v-if="row.group_id" size="small" style="cursor: pointer"
                    @click="handleClipboardGroup(row.group_id, $event)">
              {{ groupListRes.list?.find(g => g.id === row.group_id)?.name }}
            </el-tag>
          </div>
          <div class="peer-card-id">
            <span class="peer-card-label">ID</span>
            <span class="peer-card-mono">{{ row.id }}</span>
            <el-icon @click="handleClipboard(row.id, $event)"><CopyDocument/></el-icon>
          </div>
          <div class="peer-card-meta">
            <div>
              <span class="peer-card-label">{{ T('LastOnlineTime') }}</span>
              <span>{{ row.last_online_time ? timeAgo(row.last_online_time * 1000) : '-' }}</span>
            </div>
            <div v-if="row.username">
              <span class="peer-card-label">{{ T('Username') }}</span><span>{{ row.username }}</span>
            </div>
            <div v-if="row.version">
              <span class="peer-card-label">{{ T('Version') }}</span><span>{{ row.version }}</span>
            </div>
            <div v-if="row.memory">
              <span class="peer-card-label">{{ T('Memory') }}</span><span>{{ row.memory }}</span>
            </div>
          </div>
          <div v-if="expanded[row.row_id || row.id]" class="peer-card-details">
            <div v-if="row.cpu"><span class="peer-card-label">CPU</span><span>{{ row.cpu }}</span></div>
            <div v-if="row.os"><span class="peer-card-label">{{ T('Os') }}</span><span>{{ row.os }}</span></div>
            <div v-if="row.last_online_ip">
              <span class="peer-card-label">{{ T('LastOnlineIp') }}</span><span>{{ row.last_online_ip }}</span>
            </div>
            <!-- hardware inventory (GPU / disk / display / ...): rendered only
                 when the backend sends row.hardware; see hardwareRows() -->
            <template v-if="hardwareRows(row).length">
              <div class="peer-card-section">{{ T('Hardware') }}</div>
              <div v-for="h in hardwareRows(row)" :key="h.key">
                <span class="peer-card-label">{{ h.label }}</span><span :class="{'disk-low': h.key === 'disk_free' && isDiskLow(h.value)}">{{ h.value }}</span>
              </div>
            </template>
            <div v-if="row.uuid" class="peer-card-uuid">
              <span class="peer-card-label">{{ T('Uuid') }}</span><span class="peer-card-mono">{{ row.uuid }}</span>
            </div>
          </div>
          <div class="peer-card-actions">
            <el-button type="success" size="small" @click="connectByClient(row.id)">{{ T('Link') }}</el-button>
            <el-button v-if="appStore.setting.appConfig.web_client" type="success" size="small"
                       @click="toWebClientLink(row)">Web Client
            </el-button>
            <el-button size="small" @click="toEdit(row)">{{ T('Edit') }}</el-button>
            <el-button size="small" text @click="toggleExpanded(row)">
              {{ T('Details') }}
              <el-icon><ArrowUp v-if="expanded[row.row_id || row.id]"/><ArrowDown v-else/></el-icon>
            </el-button>
            <el-dropdown trigger="click" @command="(c) => cardCommand(c, row)">
              <el-button size="small" text>{{ T('More') }}</el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="ab">{{ T('AddToAddressBook') }}</el-dropdown-item>
                  <el-dropdown-item command="delete" divided>{{ T('Delete') }}</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </div>
      </div>

      <el-table v-else :data="listRes.list" v-loading="listRes.loading" border size="small" @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="55" align="center"/>
        <template v-for="c in visibleColumns.filter(cc => cc.visible)" :key="c">
          <el-table-column v-if="c.name==='id'" prop="id" label="ID" align="center" width="150">
            <template #default="{row}">
              <span>{{ row.id }} <el-icon @click="handleClipboard(row.id, $event)"><CopyDocument/></el-icon></span>
            </template>
          </el-table-column>
          <el-table-column v-if="c.name==='cpu'" prop="cpu" label="CPU" align="center" width="100" show-overflow-tooltip/>
          <el-table-column v-if="c.name==='hostname'" prop="hostname" :label="T('Hostname')" align="center" width="120"/>
          <el-table-column v-if="c.name==='memory'" prop="memory" :label="T('Memory')" align="center" width="120"/>
          <el-table-column v-if="c.name==='os'" prop="os" :label="T('Os')" align="center" width="120" show-overflow-tooltip/>
          <el-table-column v-if="c.name==='hw_gpu'" :label="T('Gpu')" align="center" width="210">
            <template #default="{row}">{{ row.hardware?.gpu ? row.hardware.gpu + (row.hardware.gpu_vram ? ' ' + row.hardware.gpu_vram : '') : '—' }}</template>
          </el-table-column>
          <el-table-column v-if="c.name==='hw_display'" :label="T('Display')" align="center" width="135">
            <template #default="{row}">{{ row.hardware?.display || '—' }}</template>
          </el-table-column>
          <el-table-column v-if="c.name==='hw_disk_free'" :label="T('DiskFree')" align="center" width="115">
            <template #default="{row}">
              <span :class="{'disk-low': isDiskLow(row.hardware?.disk_free)}">{{ row.hardware?.disk_free || '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column v-if="c.name==='hw_collected_at'" :label="T('CollectedAt')" align="center" width="145">
            <template #default="{row}">{{ row.hardware?.collected_at || '—' }}</template>
          </el-table-column>
          <el-table-column v-if="c.name==='last_online_time'" prop="last_online_time" :label="T('LastOnlineTime')" align="center" min-width="120">
            <template #default="{row}">
              <div class="last_oline_time">
                <span> {{ row.last_online_time ? timeAgo(row.last_online_time * 1000) : '-' }}</span> <span class="dot" :class="{red: timeDis(row.last_online_time) >= 60, green: timeDis(row.last_online_time)< 60}"></span>
              </div>
            </template>
          </el-table-column>
          <el-table-column v-if="c.name==='last_online_ip'" prop="last_online_ip" :label="T('LastOnlineIp')" align="center" min-width="120"/>
          <el-table-column v-if="c.name==='username'" prop="username" :label="T('Username')" align="center" width="120"/>
          <el-table-column v-if="c.name==='group_id'" prop="group_id" :label="T('Group')" align="center" width="120">
            <template #default="{row}">
              <span v-if="row.group_id"> <el-tag style="cursor: pointer" @click="handleClipboardGroup(row.group_id, $event)">{{ groupListRes.list?.find(g => g.id === row.group_id)?.name }} </el-tag> </span>
              <span v-else> - </span>
            </template>
          </el-table-column>
          <el-table-column v-if="c.name==='uuid'" prop="uuid" :label="T('Uuid')" align="center" width="120" show-overflow-tooltip/>
          <el-table-column v-if="c.name==='version'" prop="version" :label="T('Version')" align="center" width="80"/>
          <el-table-column v-if="c.name==='alias'" prop="alias" :label="T('Alias')" align="center" width="80"/>
          <el-table-column v-if="c.name==='created_at'" prop="created_at" :label="T('CreatedAt')" align="center" width="150"/>
          <el-table-column v-if="c.name==='updated_at'" prop="updated_at" :label="T('UpdatedAt')" align="center" width="150"/>
        </template>

        <el-table-column :label="T('Actions')" align="center" width="500" class-name="table-actions" fixed="right">
          <template #default="{row}">
            <el-button type="success" @click="connectByClient(row.id)">{{ T('Link') }}</el-button>
            <el-button v-if="appStore.setting.appConfig.web_client" type="success" @click="toWebClientLink(row)">Web Client</el-button>
            <el-button type="primary" @click="toAddressBook(row)">{{ T('AddToAddressBook') }}</el-button>
            <el-button @click="toEdit(row)">{{ T('Edit') }}</el-button>
            <el-button type="danger" @click="del(row)">{{ T('Delete') }}</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
    <el-card class="list-page" shadow="hover">
      <el-pagination background
                     :layout="isMobile ? 'prev, pager, next' : 'prev, pager, next, sizes, jumper'"
                     :pager-count="isMobile ? 5 : 7"
                     :small="isMobile"
                     :page-sizes="[10,20,50,100]"
                     v-model:page-size="listQuery.page_size"
                     v-model:current-page="listQuery.page"
                     :total="listRes.total">
      </el-pagination>
    </el-card>
    <el-dialog v-model="formVisible" :title="!formData.row_id?T('Create'):T('Update')" width="800">
      <el-form class="dialog-form" ref="form" :model="formData" label-width="120px">
        <el-form-item label="ID" prop="id" required>
          <el-input v-model="formData.id"></el-input>
        </el-form-item>
        <el-form-item :label="T('Group')" prop="group_id">
          <el-select v-model="formData.group_id">
            <el-option
                v-for="item in groupListRes.list"
                :key="item.id"
                :label="item.name"
                :value="item.id"
            ></el-option>
          </el-select>
        </el-form-item>
        <el-form-item :label="T('Username')" prop="username">
          <el-input v-model="formData.username"></el-input>
        </el-form-item>
        <el-form-item :label="T('Hostname')" prop="hostname">
          <el-input v-model="formData.hostname"></el-input>
        </el-form-item>
        <el-form-item label="CPU" prop="cpu">
          <el-input v-model="formData.cpu"></el-input>
        </el-form-item>
        <el-form-item :label="T('Memory')" prop="memory">
          <el-input v-model="formData.memory"></el-input>
        </el-form-item>
        <el-form-item :label="T('Os')" prop="os">
          <el-input v-model="formData.os"></el-input>
        </el-form-item>
        <el-form-item :label="T('Uuid')" prop="uuid">
          <el-input v-model="formData.uuid"></el-input>
        </el-form-item>
        <el-form-item :label="T('Version')" prop="version">
          <el-input v-model="formData.version"></el-input>
        </el-form-item>
        <el-form-item :label="T('Alias')" prop="alias">
          <el-input v-model="formData.alias"></el-input>
        </el-form-item>
        <el-form-item>
          <el-button @click="formVisible = false">{{ T('Cancel') }}</el-button>
          <el-button @click="submit" type="primary">{{ T('Submit') }}</el-button>
        </el-form-item>
      </el-form>
    </el-dialog>

    <el-dialog v-model="ABFormVisible" width="800" :title="T('Create')" destroy-on-close>
      <createABForm :peer="clickRow" @success="ABFormVisible=false" @cancel="ABFormVisible=false"></createABForm>
    </el-dialog>

    <el-dialog v-model="batchABFormVisible" width="800" :title="T('Create')">
      <el-form class="dialog-form" ref="form" :model="batchABFormData" label-width="120px">
        <el-form-item :label="T('Owner')" prop="user_id" required>
          <el-select v-model="batchABFormData.user_id" @change="changeUserForBatchCreateAB">
            <el-option
                v-for="item in allUsers"
                :key="item.id"
                :label="item.username"
                :value="item.id"
            ></el-option>
          </el-select>
        </el-form-item>
        <el-form-item :label="T('AddressBookName')" required prop="collection_id">
          <el-select v-model="batchABFormData.collection_id" clearable>
            <el-option :value="0" :label="T('MyAddressBook')"></el-option>
            <el-option v-for="c in collectionListResForBatchCreateAB.list" :key="c.id" :label="c.name" :value="c.id"></el-option>
          </el-select>
        </el-form-item>
        <!--        <el-form-item :label="T('Tags')" prop="tags">
                  <el-select v-model="batchABFormData.tags" multiple>
                    <el-option
                        v-for="item in tagListRes.list"
                        :key="item.name"
                        :label="item.name"
                        :value="item.name"
                    ></el-option>
                  </el-select>
                </el-form-item>-->
        <el-form-item>
          <el-button @click="batchABFormVisible = false">{{ T('Cancel') }}</el-button>
          <el-button @click="submitBatchAddToAB" type="primary">{{ T('Submit') }}</el-button>
        </el-form-item>
      </el-form>
    </el-dialog>

    <el-dialog v-model="columnSettingVisible" title="Column Setting">
      <div v-for="(row, key) in visibleColumns" :key="key" style="margin-bottom: 10px;display: flex;align-items: center">
        <div style="width: 200px">
          <el-checkbox v-model="row.visible" :label="true">{{ T(row.label) }}</el-checkbox>
        </div>
        <div @click="upColumn(key)" style="width: 100px;cursor: pointer">
          <el-icon :size="20">
            <ArrowUp/>
          </el-icon>
        </div>
        <div @click="downColumn(key)" style="width: 100px;cursor: pointer">
          <el-icon :size="20">
            <ArrowDown/>
          </el-icon>
        </div>
      </div>
      <span slot="footer" class="dialog-footer">
        <el-button @click="columnSettingVisible = false">{{ T('Cancel') }}</el-button>
        <el-button type="primary" @click="saveColumnSetting">{{ T('Save') }}</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script setup>
  import { computed, onActivated, onMounted, reactive, ref, watch } from 'vue'
  import { batchRemove, create, list, remove, update } from '@/api/peer'
  import { list as groupList } from '@/api/device_group'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { toWebClientLink } from '@/utils/webclient'
  import { T } from '@/utils/i18n'
  import { timeAgo } from '@/utils/time'
  import { jsonToCsv, downBlob } from '@/utils/file'
  import { loadAllUsers } from '@/global'
  import { useAppStore } from '@/store/app'
  import { connectByClient } from '@/utils/peer'
  import { ArrowDown, ArrowUp, CopyDocument, Setting } from '@element-plus/icons'
  import { handleClipboard } from '@/utils/clipboard'
  import { useMobile } from '@/utils/useMobile'
  import { batchCreateFromPeers } from '@/api/address_book'
  import { useRepositories as useCollectionRepositories } from '@/views/address_book/collection'
  import createABForm from '@/views/peer/createABForm.vue'
  import { UploadFilled } from '@element-plus/icons-vue'

  const appStore = useAppStore()
  const { isMobile } = useMobile()

  //group
  const groupListRes = reactive({
    list: [], total: 0, loading: false,
  })
  const groupListQuery = reactive({
    page: 1,
    page_size: 999,
  })
  const getGroupList = async () => {
    groupListRes.loading = true
    const res = await groupList(groupListQuery).catch(_ => false)
    groupListRes.loading = false
    if (res) {
      groupListRes.list = res.data.list
      groupListRes.total = res.data.total
    }
  }
  onMounted(getGroupList)
  //

  const listRes = reactive({
    list: [], total: 0, loading: false,
  })
  const listQuery = reactive({
    page: 1,
    page_size: 10,
    time_ago: null,
    id: '',
    hostname: '',
    username: '',
    ip: '',
  })

  const getList = async () => {
    listRes.loading = true
    const res = await list(listQuery).catch(_ => false)
    listRes.loading = false
    if (res) {
      listRes.list = res.data.list
      listRes.total = res.data.total
    }
  }
  const handlerQuery = () => {
    if (listQuery.page === 1) {
      getList()
    } else {
      listQuery.page = 1
    }
  }

  const del = async (row) => {
    const cf = await ElMessageBox.confirm(T('Confirm?', { param: T('Delete') }), {
      confirmButtonText: T('Confirm'),
      cancelButtonText: T('Cancel'),
      type: 'warning',
    }).catch(_ => false)
    if (!cf) {
      return false
    }

    const res = await remove({ row_id: row.row_id }).catch(_ => false)
    if (res) {
      ElMessage.success(T('OperationSuccess'))
      getList()
    }
  }
  onMounted(getList)
  onActivated(getList)

  watch(() => listQuery.page, getList)

  watch(() => listQuery.page_size, handlerQuery)

  const formVisible = ref(false)
  const formData = reactive({
    row_id: 0,
    group_id: null,
    cpu: '',
    hostname: '',
    id: '',
    memory: '',
    os: '',
    username: '',
    uuid: '',
    version: '',
    alias: '',
  })

  const toEdit = (row) => {
    formVisible.value = true
    //将row中的数据赋值给formData
    Object.keys(formData).forEach(key => {
      formData[key] = row[key] ?? (key === 'row_id' ? 0 : key === 'group_id' ? null : '')
    })
  }
  const toAdd = () => {
    formVisible.value = true
    //重置formData
    formData.row_id = 0
    formData.cpu = ''
    formData.hostname = ''
    formData.id = ''
    formData.memory = ''
    formData.os = ''
    formData.username = ''
    formData.uuid = ''
    formData.version = ''
    formData.alias = ''
    formData.group_id = null
  }
  const submit = async () => {
    const api = formData.row_id ? update : create
    const res = await api(formData).catch(_ => false)
    if (res) {
      ElMessage.success(T('OperationSuccess'))
      formVisible.value = false
      getList()
    }
  }

  const timeDis = (time) => {
    let now = new Date().getTime()
    let after = new Date(time * 1000).getTime()
    return (now - after) / 1000
  }

  const timeFilters = computed(() => [
    { text: T('MinutesLess', { param: 1 }, 1), value: -60 },
    { text: T('HoursLess', { param: 1 }, 1), value: -3600 },
    { text: T('DaysLess', { param: 1 }, 1), value: -86400 },
    { text: '---------', value: 0 },
    { text: T('MinutesAgo', { param: 1 }, 1), value: 60 },
    { text: T('HoursAgo', { param: 1 }, 1), value: 3600 },
    { text: T('DaysAgo', { param: 1 }, 1), value: 86400 },
    { text: T('MonthsAgo', { param: 1 }, 1), value: 2592000 },
    // { text: T('YearsAgo', { param: 1 }, 1), value: 31536000 },
  ])

  const toExport = async () => {
    const q = { ...listQuery }
    q.page_size = 10000
    q.page = 1
    const res = await list(q).catch(_ => false)
    if (res) {
      const data = res.data.list.map(item => {
        item.last_online_time = item.last_online_time ? new Date(item.last_online_time * 1000).toLocaleString() : '-'
        delete item.user_id
        delete item.user
        // hardware is an object or null: null crashes jsonToCsv, so flatten it
        const hw = item.hardware || {}
        delete item.hardware
        for (const k of ['gpu', 'gpu_vram', 'gpu_driver', 'disk', 'disk_free', 'display', 'motherboard', 'ram', 'mac', 'uptime', 'collected_at', 'status']) {
          item['hardware_' + k] = hw[k] ?? ''
        }
        return item
      })
      const csv = jsonToCsv(data)
      downBlob(csv, 'peers.csv')
    }
  }

  const showImport = ref(false)
  const canKeys = ['id', 'cpu', 'hostname', 'memory', 'os', 'username', 'uuid', 'version', 'group_id']
  const parseCsv = (file) => {
    const reader = new FileReader()
    reader.onload = async (e) => {
      const data = e.target.result
      console.log(data)
      //组装数据
      const rows = data.split('\n')
      const keys = rows[0].split(',')
      console.log(keys, rows.slice(1).map(row => row.split(',')))
      const values = rows.slice(1).map(row => {
        const obj = {}
        row.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).forEach((v, i) => {
          //去掉两边的"
          obj[keys[i]] = v.trim().replace(/^"|"$/g, '')
        })
        return obj
      }).filter(item => item.id)
      // console.log(values)
      //移除不需要的key
      values.forEach(item => {
        item.group_id = parseInt(item.group_id)
        Object.keys(item).forEach(key => {
          if (!canKeys.includes(key)) {
            delete item[key]
          }
        })
      })
      console.log(values)
      const pa = []
      values.map(item => {
        pa.push(create(item))
      })
      const res = await Promise.all(pa).catch(_ => false)
      if (res) {
        ElMessage.success(T('OperationSuccess'))
        getList()
      }

    }
    reader.readAsText(file)
    return false
  }
  const toImport = () => {
    ElMessage.warning('暂未实现')
  }

  const ABFormVisible = ref(false)
  const clickRow = ref({})
  const toAddressBook = (row) => {
    clickRow.value = row
    ABFormVisible.value = true
  }

  const multipleSelection = ref([])
  const handleSelectionChange = (val) => {
    multipleSelection.value = val
  }
  const toBatchDelete = async () => {
    if (!multipleSelection.value.length) {
      ElMessage.warning(T('PleaseSelectData'))
      return false
    }
    const cf = await ElMessageBox.confirm(T('Confirm?', { param: T('BatchDelete') }), {
      confirmButtonText: T('Confirm'),
      cancelButtonText: T('Cancel'),
      type: 'warning',
    }).catch(_ => false)
    if (!cf) {
      return false
    }

    const res = await batchRemove({ row_ids: multipleSelection.value.map(i => i.row_id) }).catch(_ => false)
    if (res) {
      ElMessage.success(T('OperationSuccess'))
      getList()
    }
  }

  // 批量添加到地址簿 start
  const { allUsers, getAllUsers } = loadAllUsers()
  onMounted(getAllUsers)
  const {
    listRes: collectionListResForBatchCreateAB,
    listQuery: collectionListQueryForBatchCreateAB,
    getList: getCollectionListForBatchCreateAB,
  } = useCollectionRepositories('admin')
  collectionListQueryForBatchCreateAB.page_size = 9999
  const changeUserForBatchCreateAB = (val) => {
    batchABFormData.value.collection_id = 0
    collectionListQueryForBatchCreateAB.user_id = val
    getCollectionListForBatchCreateAB()
  }
  const batchABFormVisible = ref(false)
  const toBatchAddToAB = () => {
    batchABFormVisible.value = true
  }
  const batchABFormData = ref({
    collection_id: 0,
    tags: [],
    peer_ids: [],
    user_id: null,
  })
  const submitBatchAddToAB = async () => {
    if (multipleSelection.value.length === 0) {
      ElMessage.warning(T('PleaseSelectData'))
      return false
    }
    batchABFormData.value.peer_ids = multipleSelection.value.map(i => i.row_id)
    if (!batchABFormData.value.peer_ids.length) {
      ElMessage.warning(T('PleaseSelectData'))
      return false
    }

    const res = await batchCreateFromPeers(batchABFormData.value).catch(_ => false)
    if (res) {
      ElMessage.success(T('OperationSuccess'))
      batchABFormVisible.value = false
    }
  }
  // 批量添加到地址簿 end

  const columnSettingVisible = ref(false)
  const allColumns = ref([
    { name: 'id', visible: true, label: 'Id' },
    { name: 'cpu', visible: true, label: 'Cpu' },
    { name: 'hostname', visible: true, label: 'Hostname' },
    { name: 'memory', visible: true, label: 'Memory' },
    { name: 'os', visible: true, label: 'Os' },
    { name: 'hw_gpu', visible: true, label: 'Gpu' },
    { name: 'hw_display', visible: true, label: 'Display' },
    { name: 'hw_disk_free', visible: false, label: 'DiskFree' },
    { name: 'hw_collected_at', visible: false, label: 'CollectedAt' },
    { name: 'last_online_time', visible: true, label: 'LastOnlineTime' },
    { name: 'last_online_ip', visible: true, label: 'LastOnlineIp' },
    { name: 'username', visible: true, label: 'Username' },
    { name: 'group_id', visible: true, label: 'Group' },
    { name: 'uuid', visible: true, label: 'Uuid' },
    { name: 'version', visible: true, label: 'Version' },
    { name: 'alias', visible: true, label: 'Alias' },
    { name: 'created_at', visible: true, label: 'CreatedAt' },
    { name: 'updated_at', visible: true, label: 'UpdatedAt' },
  ])
  // Saved settings predate any newly added columns, so merge instead of
  // replacing: keep the user's order/visibility, slot new columns in at
  // their default position, drop columns that no longer exist.
  const loadColumns = () => {
    let saved = null
    try { saved = JSON.parse(localStorage.getItem('peer_visible_columns')) } catch (_) {}
    if (!Array.isArray(saved) || !saved.length) return allColumns.value
    const defaults = allColumns.value
    const cols = saved.filter(c => defaults.some(d => d.name === c.name))
    defaults.forEach((d, i) => {
      if (cols.some(c => c.name === d.name)) return
      let at = cols.length
      for (let j = i - 1; j >= 0; j--) {
        const k = cols.findIndex(c => c.name === defaults[j].name)
        if (k >= 0) { at = k + 1; break }
      }
      cols.splice(at, 0, { ...d })
    })
    return cols
  }
  const visibleColumns = ref(loadColumns())
  const showColumnSetting = () => {
    columnSettingVisible.value = true
  }
  const saveColumnSetting = () => {
    localStorage.setItem('peer_visible_columns', JSON.stringify(visibleColumns.value))
    ElMessage.success(T('OperationSuccess'))
    columnSettingVisible.value = false
  }

  const upColumn = (index) => {
    if (index === 0) return
    const col = visibleColumns.value[index]
    visibleColumns.value.splice(index, 1)
    visibleColumns.value.splice(index - 1, 0, col)

  }
  const downColumn = (index) => {
    if (index === visibleColumns.value.length - 1) return
    const col = visibleColumns.value[index]
    visibleColumns.value.splice(index, 1)
    visibleColumns.value.splice(index + 1, 0, col)

  }


  // ---- narrow-screen device cards ----
  const isOnline = (row) => !!row.last_online_time && timeDis(row.last_online_time) < 60
  const expanded = ref({})
  const toggleExpanded = (row) => {
    const k = row.row_id || row.id
    expanded.value[k] = !expanded.value[k]
  }
  const isSelected = (row) => multipleSelection.value.some(i => i.row_id === row.row_id)
  const toggleSelection = (row, checked) => {
    multipleSelection.value = checked
      ? [...multipleSelection.value, row]
      : multipleSelection.value.filter(i => i.row_id !== row.row_id)
  }
  const cardCommand = (cmd, row) => {
    if (cmd === 'ab') toAddressBook(row)
    if (cmd === 'delete') del(row)
  }
  // Hardware inventory extension point: the inventory job will attach
  // row.hardware (object); known keys keep this order, any extra keys the
  // backend adds are shown after them, so new fields need no template change.
  const HARDWARE_LABELS = {
    gpu: 'GPU', gpu_vram: 'VRAM', gpu_driver: 'GPU Driver',
    disk: 'Disk', disk_free: 'Disk Free', display: 'Display',
    motherboard: 'Motherboard', ram: 'RAM', mac: 'MAC', uptime: 'Uptime',
    collected_at: 'Collected', status: 'Inventory Status',
  }
  // "C: 236GB" -> low when under 30GB; unparsable values are never flagged
  const isDiskLow = (v) => {
    const m = String(v ?? '').match(/([\d.]+)\s*(TB|GB|MB)/i)
    if (!m) return false
    const n = parseFloat(m[1])
    if (!isFinite(n)) return false
    const gb = /tb/i.test(m[2]) ? n * 1024 : /mb/i.test(m[2]) ? n / 1024 : n
    return gb < 30
  }
  const hardwareRows = (row) => {
    const hw = row?.hardware
    if (!hw || typeof hw !== 'object') return []
    const keys = [...Object.keys(HARDWARE_LABELS).filter(k => k in hw),
      ...Object.keys(hw).filter(k => !(k in HARDWARE_LABELS))]
    return keys
      // a successful inventory needs no status line; failed/unsupported does
      .filter(k => !(k === 'status' && hw[k] === 'ok'))
      .filter(k => hw[k] !== null && hw[k] !== undefined && hw[k] !== '')
      .map(k => ({
        key: k,
        label: HARDWARE_LABELS[k] || k,
        value: Array.isArray(hw[k]) ? hw[k].join(' / ') : String(hw[k]),
      }))
  }

  const handleClipboardGroup = (text, event) => {
    listQuery.group_id = text
    getList()
  }
</script>

<style scoped lang="scss">
.list-query .el-select {
  --el-select-width: 180px;
}

.last_oline_time {
  display: flex;
  justify-content: center;
  align-items: center;
}

.dot {
  width: 6px;
  height: 6px;
  display: block;
  border-radius: 50%;
  margin-left: 10px;

  &.red {
    background-color: red;
  }

  &.green {
    background-color: green;
  }
}

.peer-cards {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 60px;
}

.peer-card {
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  padding: 10px 12px;
  background: var(--el-bg-color);
}

.peer-card-head {
  display: flex;
  align-items: center;
  gap: 8px;

  .dot { margin-left: 0; flex: 0 0 auto; }
}

.peer-card-name {
  font-weight: 600;
  font-size: 15px;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.peer-card-sub {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  color: var(--el-text-color-secondary);
  font-size: 13px;
  margin-top: 2px;

  &:empty { display: none; }
}

.peer-card-id {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;

  .el-icon { cursor: pointer; padding: 4px; }
}

.peer-card-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  word-break: break-all;
}

.peer-card-label {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  margin-right: 6px;
  flex: 0 0 auto;
}

.peer-card-meta {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px 12px;
  margin-top: 6px;
  font-size: 13px;

  > div { min-width: 0; overflow-wrap: anywhere; }
}

.peer-card-details {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed var(--el-border-color-lighter);
  font-size: 13px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow-wrap: anywhere;
}

.peer-card-section {
  font-weight: 600;
  margin-top: 4px;
}

.peer-card-uuid { font-size: 12px; }

.disk-low { color: var(--el-color-danger); font-weight: 600; }

.peer-card-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  margin-top: 10px;

  .el-button { margin-left: 0; }
}

@media (max-width: 768px) {
  // six filters stacked one-per-row would fill the first screen; two columns instead
  .peer-query :deep(.el-form--inline) {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2px 12px;
  }
  .peer-query :deep(.el-form--inline .el-form-item) {
    display: block;
    width: auto;
    min-width: 0;
    margin-bottom: 8px;
  }
  .peer-query :deep(.el-form--inline .el-form-item__label) {
    width: auto !important;
    flex: none;
    display: block;
    text-align: left;
    justify-content: flex-start;
    line-height: 1.7;
    padding: 0;
  }
  .peer-query :deep(.el-form--inline .el-form-item:last-child) {
    grid-column: 1 / -1;
    margin-top: 2px;
  }
}
</style>
