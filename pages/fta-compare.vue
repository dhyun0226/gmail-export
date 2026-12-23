<template>
  <div>
    <div class="page-header mb-6">
      <h1 class="page-title">FTA 수량 비교</h1>
      <p class="page-subtitle">
        Reclaim 엑셀과 수입데이터 엑셀의 (수입신고번호 + PN)별 수량 합계를 집계하여 초과·불일치 여부를 검증합니다.
      </p>
    </div>

    <!-- 파일 업로드 영역 -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
      <!-- 엑셀 1: Reclaim -->
      <div
        @drop.prevent="onDrop($event, 'reclaim')"
        @dragover.prevent="dragOverReclaim = true"
        @dragleave.prevent="dragOverReclaim = false"
        :class="[
          'bg-white rounded-xl border-2 border-dashed p-5 transition-all',
          dragOverReclaim
            ? 'border-blue-400 bg-blue-50/50'
            : reclaimFile
              ? 'border-emerald-300 bg-emerald-50/20'
              : 'border-gray-200 hover:border-gray-300'
        ]"
      >
        <div class="flex items-start justify-between gap-2 mb-3">
          <div>
            <span class="badge badge-blue mb-1.5">엑셀 1 · 검증 대상</span>
            <h2 class="text-sm font-bold text-gray-900">FTA Reclaim 데이터</h2>
            <p class="text-xs text-gray-500 mt-0.5">
              {{ reclaimCols.declCol }}열 수입신고번호 · {{ reclaimCols.pnCol }}열 PN · {{ reclaimCols.qtyCol }}열 수량
            </p>
          </div>
          <button
            v-if="reclaimFile"
            @click="clearFile('reclaim')"
            class="text-gray-400 hover:text-red-500 p-1 rounded transition-colors"
            title="파일 제거"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <input
          ref="reclaimInput"
          type="file"
          accept=".xlsx,.xls"
          @change="onFileSelect($event, 'reclaim')"
          :disabled="processing"
          class="hidden"
        />

        <div
          v-if="!reclaimFile"
          @click="reclaimInput?.click()"
          class="cursor-pointer rounded-lg border border-gray-200 bg-gray-50/70 hover:bg-gray-100/70 py-6 px-4 text-center transition-colors"
        >
          <svg class="w-7 h-7 text-gray-400 mx-auto mb-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <p class="text-xs font-medium text-gray-700">클릭 또는 드래그하여 업로드 (.xlsx, .xls)</p>
        </div>

        <div v-else class="flex items-center justify-between gap-3 rounded-lg bg-white border border-emerald-200 px-3.5 py-2.5">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clip-rule="evenodd" />
              </svg>
            </div>
            <div class="min-w-0">
              <p class="text-xs font-semibold text-gray-900 truncate">{{ reclaimFile.name }}</p>
              <p class="text-[11px] text-gray-500">{{ formatSize(reclaimFile.size) }}</p>
            </div>
          </div>
          <button
            @click="reclaimInput?.click()"
            class="btn btn-secondary btn-sm shrink-0"
            :disabled="processing"
          >
            변경
          </button>
        </div>
      </div>

      <!-- 엑셀 2: 수입데이터 -->
      <div
        @drop.prevent="onDrop($event, 'import')"
        @dragover.prevent="dragOverImport = true"
        @dragleave.prevent="dragOverImport = false"
        :class="[
          'bg-white rounded-xl border-2 border-dashed p-5 transition-all',
          dragOverImport
            ? 'border-blue-400 bg-blue-50/50'
            : importFile
              ? 'border-emerald-300 bg-emerald-50/20'
              : 'border-gray-200 hover:border-gray-300'
        ]"
      >
        <div class="flex items-start justify-between gap-2 mb-3">
          <div>
            <span class="badge badge-gray mb-1.5">엑셀 2 · 기준 데이터 (전체 범위)</span>
            <h2 class="text-sm font-bold text-gray-900">수입 데이터</h2>
            <p class="text-xs text-gray-500 mt-0.5">
              {{ importCols.declCol }}열 수입신고번호 · {{ importCols.pnCol }}열 PN · {{ importCols.qtyCol }}열 수량
            </p>
          </div>
          <button
            v-if="importFile"
            @click="clearFile('import')"
            class="text-gray-400 hover:text-red-500 p-1 rounded transition-colors"
            title="파일 제거"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <input
          ref="importInput"
          type="file"
          accept=".xlsx,.xls"
          @change="onFileSelect($event, 'import')"
          :disabled="processing"
          class="hidden"
        />

        <div
          v-if="!importFile"
          @click="importInput?.click()"
          class="cursor-pointer rounded-lg border border-gray-200 bg-gray-50/70 hover:bg-gray-100/70 py-6 px-4 text-center transition-colors"
        >
          <svg class="w-7 h-7 text-gray-400 mx-auto mb-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <p class="text-xs font-medium text-gray-700">클릭 또는 드래그하여 업로드 (.xlsx, .xls)</p>
        </div>

        <div v-else class="flex items-center justify-between gap-3 rounded-lg bg-white border border-emerald-200 px-3.5 py-2.5">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clip-rule="evenodd" />
              </svg>
            </div>
            <div class="min-w-0">
              <p class="text-xs font-semibold text-gray-900 truncate">{{ importFile.name }}</p>
              <p class="text-[11px] text-gray-500">{{ formatSize(importFile.size) }}</p>
            </div>
          </div>
          <button
            @click="importInput?.click()"
            class="btn btn-secondary btn-sm shrink-0"
            :disabled="processing"
          >
            변경
          </button>
        </div>
      </div>
    </div>

    <!-- 열 설정 (접이식) & 실행 버튼 -->
    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
      <div class="flex items-center gap-2">
        <button
          @click="runCompare"
          :disabled="!reclaimFile || !importFile || processing"
          class="btn btn-primary btn-lg gap-2"
        >
          <span v-if="processing" class="spinner-sm border-white/30 border-t-white" />
          <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
          {{ processing ? '분석 중...' : '수량 합계 비교 실행' }}
        </button>

        <button
          v-if="result"
          @click="downloadExcel"
          :disabled="downloading"
          class="btn btn-accent btn-lg gap-2"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z" />
          </svg>
          {{ downloading ? '생성 중...' : '비교결과 Excel 다운로드' }}
        </button>

        <button
          v-if="reclaimFile || importFile || result"
          @click="resetAll"
          :disabled="processing"
          class="btn btn-secondary btn-lg"
        >
          초기화
        </button>
      </div>

      <button
        @click="showColConfig = !showColConfig"
        class="btn btn-ghost btn-sm text-gray-500"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        열 설정 {{ showColConfig ? '접기' : '' }}
      </button>
    </div>

    <!-- 열 설정 패널 -->
    <div v-if="showColConfig" class="card p-4 mb-6 bg-gray-50/70">
      <div class="flex items-center justify-between mb-3">
        <p class="text-xs font-semibold text-gray-700">엑셀 열 매핑 설정 (헤더 행 및 열 문자)</p>
        <button @click="resetColConfig" class="text-xs text-blue-600 hover:underline">기본값 복원</button>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="bg-white p-3 rounded-lg border border-gray-200">
          <p class="text-xs font-bold text-gray-700 mb-2">엑셀 1 (Reclaim)</p>
          <div class="grid grid-cols-4 gap-2">
            <div>
              <label class="block text-[11px] text-gray-500 mb-1">수입신고번호</label>
              <input v-model="reclaimCols.declCol" type="text" class="form-input h-8 text-xs uppercase text-center" />
            </div>
            <div>
              <label class="block text-[11px] text-gray-500 mb-1">PN</label>
              <input v-model="reclaimCols.pnCol" type="text" class="form-input h-8 text-xs uppercase text-center" />
            </div>
            <div>
              <label class="block text-[11px] text-gray-500 mb-1">수량</label>
              <input v-model="reclaimCols.qtyCol" type="text" class="form-input h-8 text-xs uppercase text-center" />
            </div>
            <div>
              <label class="block text-[11px] text-gray-500 mb-1">헤더 행</label>
              <input v-model.number="reclaimCols.headerRow" type="number" min="0" class="form-input h-8 text-xs text-center" />
            </div>
          </div>
        </div>

        <div class="bg-white p-3 rounded-lg border border-gray-200">
          <p class="text-xs font-bold text-gray-700 mb-2">엑셀 2 (수입데이터)</p>
          <div class="grid grid-cols-4 gap-2">
            <div>
              <label class="block text-[11px] text-gray-500 mb-1">수입신고번호</label>
              <input v-model="importCols.declCol" type="text" class="form-input h-8 text-xs uppercase text-center" />
            </div>
            <div>
              <label class="block text-[11px] text-gray-500 mb-1">PN</label>
              <input v-model="importCols.pnCol" type="text" class="form-input h-8 text-xs uppercase text-center" />
            </div>
            <div>
              <label class="block text-[11px] text-gray-500 mb-1">수량</label>
              <input v-model="importCols.qtyCol" type="text" class="form-input h-8 text-xs uppercase text-center" />
            </div>
            <div>
              <label class="block text-[11px] text-gray-500 mb-1">헤더 행</label>
              <input v-model.number="importCols.headerRow" type="number" min="0" class="form-input h-8 text-xs text-center" />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 에러 메시지 -->
    <div v-if="error" class="alert alert-error mb-6">
      <svg class="w-5 h-5 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span>{{ error }}</span>
    </div>

    <!-- 결과 섹션 -->
    <div v-if="result" class="space-y-5">
      <!-- 요약 Stat Cards -->
      <div class="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <button
          @click="selectStatusFilter('all')"
          :class="[
            'stat-card text-left transition-all cursor-pointer bg-white',
            activeTab === 'compare' && statusFilter === 'all' ? 'ring-2 ring-gray-900 border-gray-900' : 'border-gray-200 hover:border-gray-300'
          ]"
        >
          <p class="text-[11px] font-medium text-gray-500">비교 대상 (Reclaim)</p>
          <p class="text-xl font-bold text-gray-900 mt-1">{{ formatNum(result.summary.total) }}<span class="text-xs font-normal text-gray-400 ml-0.5">건</span></p>
          <p class="text-[11px] text-gray-400 mt-0.5">원본 {{ formatNum(result.reclaim.totalDataRows) }}행 집계</p>
        </button>

        <button
          @click="selectStatusFilter('match')"
          :class="[
            'stat-card text-left transition-all cursor-pointer bg-emerald-50/40',
            activeTab === 'compare' && statusFilter === 'match' ? 'ring-2 ring-emerald-600 border-emerald-500' : 'border-emerald-200 hover:border-emerald-300'
          ]"
        >
          <p class="text-[11px] font-medium text-emerald-700">일치 (정상)</p>
          <p class="text-xl font-bold text-emerald-700 mt-1">{{ formatNum(result.summary.match) }}<span class="text-xs font-normal text-emerald-600/70 ml-0.5">건</span></p>
          <p class="text-[11px] text-emerald-600/80 mt-0.5">수량 동일</p>
        </button>

        <button
          @click="selectStatusFilter('less')"
          :class="[
            'stat-card text-left transition-all cursor-pointer bg-amber-50/40',
            activeTab === 'compare' && statusFilter === 'less' ? 'ring-2 ring-amber-500 border-amber-500' : 'border-amber-200 hover:border-amber-300'
          ]"
        >
          <p class="text-[11px] font-medium text-amber-700">미만 (초과 아님)</p>
          <p class="text-xl font-bold text-amber-700 mt-1">{{ formatNum(result.summary.less) }}<span class="text-xs font-normal text-amber-600/70 ml-0.5">건</span></p>
          <p class="text-[11px] text-amber-600/80 mt-0.5">Reclaim &lt; 수입수량</p>
        </button>

        <button
          @click="selectStatusFilter('exceed')"
          :class="[
            'stat-card text-left transition-all cursor-pointer bg-red-50/50',
            activeTab === 'compare' && statusFilter === 'exceed' ? 'ring-2 ring-red-600 border-red-500' : 'border-red-200 hover:border-red-300'
          ]"
        >
          <p class="text-[11px] font-medium text-red-700">초과 (오류)</p>
          <p class="text-xl font-bold text-red-600 mt-1">{{ formatNum(result.summary.exceed) }}<span class="text-xs font-normal text-red-500/70 ml-0.5">건</span></p>
          <p class="text-[11px] text-red-600/80 mt-0.5">Reclaim &gt; 수입수량</p>
        </button>

        <button
          @click="selectStatusFilter('missing')"
          :class="[
            'stat-card text-left transition-all cursor-pointer bg-purple-50/40',
            activeTab === 'compare' && statusFilter === 'missing' ? 'ring-2 ring-purple-600 border-purple-500' : 'border-purple-200 hover:border-purple-300'
          ]"
        >
          <p class="text-[11px] font-medium text-purple-700">미존재 (오류)</p>
          <p class="text-xl font-bold text-purple-700 mt-1">{{ formatNum(result.summary.missing) }}<span class="text-xs font-normal text-purple-600/70 ml-0.5">건</span></p>
          <p class="text-[11px] text-purple-600/80 mt-0.5">수입데이터에 없음</p>
        </button>
      </div>

      <!-- 집계 메타데이터 바 -->
      <div class="bg-white rounded-lg border border-gray-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            <strong class="text-gray-800">엑셀 1 (Reclaim):</strong>
            {{ formatNum(result.reclaim.totalDataRows) }}행 → {{ formatNum(result.reclaim.uniqueKeyCount) }}건
            (중복 합산 {{ formatNum(result.reclaim.mergedKeyCount) }}건 · 총수량 {{ formatNum(result.reclaim.totalQty) }})
          </span>
          <span class="text-gray-300">|</span>
          <span>
            <strong class="text-gray-800">엑셀 2 (수입데이터):</strong>
            {{ formatNum(result.importData.totalDataRows) }}행 → {{ formatNum(result.importData.uniqueKeyCount) }}건
            (중복 합산 {{ formatNum(result.importData.mergedKeyCount) }}건 · 총수량 {{ formatNum(result.importData.totalQty) }})
          </span>
        </div>
        <span
          v-if="result.reclaim.invalidQtyRows > 0 || result.importData.invalidQtyRows > 0"
          class="text-amber-600 font-medium"
        >
          수량 오류 제외: 엑셀1 {{ result.reclaim.invalidQtyRows }}행 / 엑셀2 {{ result.importData.invalidQtyRows }}행
        </span>
      </div>

      <!-- 메인 결과 카드 -->
      <div class="card overflow-hidden">
        <!-- 뷰 탭 + 검색 바 -->
        <div class="px-5 py-3.5 border-b border-gray-200 bg-gray-50/70 flex flex-wrap items-center justify-between gap-3">
          <div class="segment-control w-full sm:w-auto sm:min-w-[380px]">
            <button
              @click="switchTab('compare')"
              :class="['segment-btn px-3', activeTab === 'compare' ? 'segment-btn-active' : 'segment-btn-inactive']"
            >
              비교 결과 ({{ formatNum(result.summary.total) }})
            </button>
            <button
              @click="switchTab('reclaim')"
              :class="['segment-btn px-3', activeTab === 'reclaim' ? 'segment-btn-active' : 'segment-btn-inactive']"
            >
              엑셀1 집계 ({{ formatNum(result.reclaim.uniqueKeyCount) }})
            </button>
            <button
              @click="switchTab('import')"
              :class="['segment-btn px-3', activeTab === 'import' ? 'segment-btn-active' : 'segment-btn-inactive']"
            >
              엑셀2 집계 ({{ formatNum(result.importData.uniqueKeyCount) }})
            </button>
          </div>

          <div class="flex items-center gap-2 w-full sm:w-auto">
            <div class="relative flex-1 sm:w-64">
              <svg class="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                v-model="searchQuery"
                type="text"
                placeholder="수입신고번호 또는 PN 검색..."
                class="form-input pl-9 h-8 text-xs"
              />
            </div>
          </div>
        </div>

        <!-- 보조 필터 바 -->
        <div class="px-5 py-2.5 border-b border-gray-100 bg-white flex flex-wrap items-center justify-between gap-2">
          <!-- 비교 탭 필터 -->
          <div v-if="activeTab === 'compare'" class="flex flex-wrap items-center gap-1.5">
            <button
              v-for="pill in statusPills"
              :key="pill.value"
              @click="statusFilter = pill.value; displayLimit = 100"
              :class="[
                'px-2.5 py-1 rounded-md text-xs font-medium transition-colors',
                statusFilter === pill.value
                  ? 'bg-gray-900 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              ]"
            >
              {{ pill.label }} ({{ formatNum(pill.count) }})
            </button>
          </div>

          <!-- 집계 탭 필터 (중복 합산 행만 보기) -->
          <div v-else class="flex items-center gap-3">
            <label class="inline-flex items-center gap-2 text-xs text-gray-600 cursor-pointer select-none">
              <input
                v-model="onlyMergedRows"
                type="checkbox"
                class="rounded border-gray-300 text-gray-900 focus:ring-gray-900"
              />
              <span>2행 이상 합산된 항목만 보기</span>
            </label>
          </div>

          <p class="text-xs text-gray-500">
            표시: <strong class="text-gray-800">{{ formatNum(currentFilteredList.length) }}</strong>건
          </p>
        </div>

        <!-- 테이블 1: 비교 결과 -->
        <div v-if="activeTab === 'compare'" class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th class="text-center w-12">순번</th>
                <th>수입신고번호</th>
                <th>PN</th>
                <th class="text-right">Reclaim 수량</th>
                <th class="text-center">Reclaim 행수</th>
                <th class="text-right">수입데이터 수량</th>
                <th class="text-center">수입 행수</th>
                <th class="text-right">차이</th>
                <th class="text-center">검증결과</th>
                <th>비고</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(item, idx) in visibleCompareItems"
                :key="item.key"
                :class="{
                  'bg-red-50/40': item.status === 'exceed',
                  'bg-purple-50/30': item.status === 'missing',
                  'bg-amber-50/30': item.status === 'less',
                }"
              >
                <td class="text-center text-gray-400">{{ idx + 1 }}</td>
                <td class="font-mono font-medium text-gray-900">{{ item.decl }}</td>
                <td class="font-mono text-gray-800">{{ item.pn }}</td>
                <td class="text-right font-semibold text-gray-900">{{ formatNum(item.reclaimQty) }}</td>
                <td class="text-center">
                  <span :class="item.reclaimRowCount > 1 ? 'badge badge-blue' : 'text-gray-400 text-xs'">
                    {{ item.reclaimRowCount }}행
                  </span>
                </td>
                <td class="text-right font-semibold text-gray-900">
                  {{ item.importQty !== null ? formatNum(item.importQty) : '-' }}
                </td>
                <td class="text-center">
                  <span v-if="item.importRowCount > 0" :class="item.importRowCount > 1 ? 'badge badge-blue' : 'text-gray-400 text-xs'">
                    {{ item.importRowCount }}행
                  </span>
                  <span v-else class="text-gray-300 text-xs">-</span>
                </td>
                <td class="text-right font-mono font-semibold">
                  <span
                    v-if="item.diff !== null"
                    :class="{
                      'text-emerald-600': item.diff === 0,
                      'text-amber-600': item.diff < 0,
                      'text-red-600': item.diff > 0,
                    }"
                  >
                    {{ item.diff > 0 ? `+${formatNum(item.diff)}` : formatNum(item.diff) }}
                  </span>
                  <span v-else class="text-gray-300">-</span>
                </td>
                <td class="text-center">
                  <span :class="statusBadgeClass(item.status)">
                    {{ STATUS_LABELS[item.status] }}
                  </span>
                </td>
                <td class="text-xs text-gray-500">{{ item.note || '-' }}</td>
              </tr>
              <tr v-if="visibleCompareItems.length === 0">
                <td colspan="10" class="text-center py-12 text-gray-400">
                  조건에 맞는 항목이 없습니다.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 테이블 2 & 3: 엑셀 1 / 엑셀 2 집계 결과 -->
        <div v-else class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th class="text-center w-14">순번</th>
                <th>수입신고번호</th>
                <th>PN</th>
                <th class="text-right">수량 합계</th>
                <th class="text-center">합산 행수</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, idx) in visibleAggItems" :key="item.key">
                <td class="text-center text-gray-400">{{ idx + 1 }}</td>
                <td class="font-mono font-medium text-gray-900">{{ item.decl }}</td>
                <td class="font-mono text-gray-800">{{ item.pn }}</td>
                <td class="text-right font-semibold text-gray-900">{{ formatNum(item.qty) }}</td>
                <td class="text-center">
                  <span :class="item.rowCount > 1 ? 'badge badge-blue' : 'text-gray-400 text-xs'">
                    {{ item.rowCount }}행
                  </span>
                </td>
              </tr>
              <tr v-if="visibleAggItems.length === 0">
                <td colspan="5" class="text-center py-12 text-gray-400">
                  조건에 맞는 항목이 없습니다.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 더 보기 -->
        <div
          v-if="currentFilteredList.length > displayLimit"
          class="px-5 py-3 border-t border-gray-200 bg-gray-50/70 flex items-center justify-center gap-3"
        >
          <button @click="displayLimit += 100" class="btn btn-secondary btn-md">
            더 보기 (+100건 / {{ formatNum(currentFilteredList.length - displayLimit) }}건 남음)
          </button>
          <button
            v-if="currentFilteredList.length <= 5000"
            @click="displayLimit = currentFilteredList.length"
            class="btn btn-ghost btn-md"
          >
            전체 표시
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue';
import {
  DEFAULT_RECLAIM_COLS,
  DEFAULT_IMPORT_COLS,
  STATUS_LABELS,
  parseAndAggregateExcel,
  compareAggregations,
  buildComparisonWorkbook,
  type ColumnConfig,
  type ComparisonResult,
  type CompareStatus,
  type ComparisonItem,
  type AggregatedItem,
} from '~/utils/ftaCompare';

type TabKey = 'compare' | 'reclaim' | 'import';
type StatusFilter = 'all' | 'issues' | CompareStatus;

const reclaimInput = ref<HTMLInputElement | null>(null);
const importInput = ref<HTMLInputElement | null>(null);

const reclaimFile = ref<File | null>(null);
const importFile = ref<File | null>(null);
const dragOverReclaim = ref(false);
const dragOverImport = ref(false);

const showColConfig = ref(false);
const reclaimCols = reactive<ColumnConfig>({ ...DEFAULT_RECLAIM_COLS });
const importCols = reactive<ColumnConfig>({ ...DEFAULT_IMPORT_COLS });

const processing = ref(false);
const downloading = ref(false);
const error = ref('');
const result = ref<ComparisonResult | null>(null);

const activeTab = ref<TabKey>('compare');
const statusFilter = ref<StatusFilter>('all');
const searchQuery = ref('');
const onlyMergedRows = ref(false);
const displayLimit = ref(100);

const isValidExcel = (file: File) => /\.(xlsx|xls)$/i.test(file.name);

const setFile = (file: File, target: 'reclaim' | 'import') => {
  if (!isValidExcel(file)) {
    error.value = '엑셀 파일(.xlsx, .xls)만 업로드할 수 있습니다.';
    return;
  }
  error.value = '';
  if (target === 'reclaim') {
    reclaimFile.value = file;
  } else {
    importFile.value = file;
  }
};

const onFileSelect = (e: Event, target: 'reclaim' | 'import') => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) setFile(file, target);
};

const onDrop = (e: DragEvent, target: 'reclaim' | 'import') => {
  if (target === 'reclaim') dragOverReclaim.value = false;
  else dragOverImport.value = false;
  const file = e.dataTransfer?.files?.[0];
  if (file) setFile(file, target);
};

const clearFile = (target: 'reclaim' | 'import') => {
  if (target === 'reclaim') {
    reclaimFile.value = null;
    if (reclaimInput.value) reclaimInput.value.value = '';
  } else {
    importFile.value = null;
    if (importInput.value) importInput.value.value = '';
  }
  result.value = null;
  error.value = '';
};

const resetColConfig = () => {
  Object.assign(reclaimCols, DEFAULT_RECLAIM_COLS);
  Object.assign(importCols, DEFAULT_IMPORT_COLS);
};

const resetAll = () => {
  clearFile('reclaim');
  clearFile('import');
  searchQuery.value = '';
  statusFilter.value = 'all';
  activeTab.value = 'compare';
  onlyMergedRows.value = false;
  displayLimit.value = 100;
};

const runCompare = async () => {
  if (!reclaimFile.value || !importFile.value) return;

  processing.value = true;
  error.value = '';
  result.value = null;

  try {
    const [buf1, buf2] = await Promise.all([
      reclaimFile.value.arrayBuffer(),
      importFile.value.arrayBuffer(),
    ]);

    const [reclaimAgg, importAgg] = await Promise.all([
      parseAndAggregateExcel(buf1, reclaimFile.value.name, { ...reclaimCols }),
      parseAndAggregateExcel(buf2, importFile.value.name, { ...importCols }),
    ]);

    if (reclaimAgg.uniqueKeyCount === 0) {
      throw new Error('엑셀 1 (Reclaim)에서 유효한 데이터를 찾지 못했습니다. 열 설정을 확인해주세요.');
    }
    if (importAgg.uniqueKeyCount === 0) {
      throw new Error('엑셀 2 (수입데이터)에서 유효한 데이터를 찾지 못했습니다. 열 설정을 확인해주세요.');
    }

    result.value = compareAggregations(reclaimAgg, importAgg);
    activeTab.value = 'compare';
    statusFilter.value = 'all';
    displayLimit.value = 100;
  } catch (err: any) {
    console.error('[FTA Compare] Error:', err);
    error.value = err?.message || '엑셀 분석 중 오류가 발생했습니다.';
  } finally {
    processing.value = false;
  }
};

const statusPills = computed(() => {
  if (!result.value) return [];
  const s = result.value.summary;
  return [
    { value: 'all' as StatusFilter, label: '전체', count: s.total },
    { value: 'issues' as StatusFilter, label: '확인필요', count: s.issueCount },
    { value: 'exceed' as StatusFilter, label: '초과', count: s.exceed },
    { value: 'missing' as StatusFilter, label: '미존재', count: s.missing },
    { value: 'less' as StatusFilter, label: '미만', count: s.less },
    { value: 'match' as StatusFilter, label: '일치', count: s.match },
  ];
});

const selectStatusFilter = (filter: StatusFilter) => {
  activeTab.value = 'compare';
  statusFilter.value = filter;
  displayLimit.value = 100;
};

const switchTab = (tab: TabKey) => {
  activeTab.value = tab;
  displayLimit.value = 100;
};

const filteredCompareItems = computed<ComparisonItem[]>(() => {
  if (!result.value) return [];
  const q = searchQuery.value.trim().toLowerCase();
  return result.value.comparisons.filter((item) => {
    if (statusFilter.value === 'issues') {
      if (item.status === 'match') return false;
    } else if (statusFilter.value !== 'all') {
      if (item.status !== statusFilter.value) return false;
    }
    if (q) {
      return item.decl.toLowerCase().includes(q) || item.pn.toLowerCase().includes(q);
    }
    return true;
  });
});

const filteredAggItems = computed<AggregatedItem[]>(() => {
  if (!result.value) return [];
  const source = activeTab.value === 'reclaim'
    ? result.value.reclaim.items
    : result.value.importData.items;
  const q = searchQuery.value.trim().toLowerCase();

  return source.filter((item) => {
    if (onlyMergedRows.value && item.rowCount <= 1) return false;
    if (q) {
      return item.decl.toLowerCase().includes(q) || item.pn.toLowerCase().includes(q);
    }
    return true;
  });
});

const currentFilteredList = computed(() =>
  activeTab.value === 'compare' ? filteredCompareItems.value : filteredAggItems.value
);

const visibleCompareItems = computed(() =>
  filteredCompareItems.value.slice(0, displayLimit.value)
);

const visibleAggItems = computed(() =>
  filteredAggItems.value.slice(0, displayLimit.value)
);

const downloadExcel = async () => {
  if (!result.value) return;
  downloading.value = true;
  try {
    const XLSX = await import('xlsx');
    const wb = await buildComparisonWorkbook(result.value);
    const dateStr = new Date().toISOString().split('T')[0];
    XLSX.writeFile(wb, `FTA_수량비교_${dateStr}.xlsx`);
  } catch (err: any) {
    console.error('[FTA Compare] Export Error:', err);
    error.value = 'Excel 파일 생성 중 오류가 발생했습니다.';
  } finally {
    downloading.value = false;
  }
};

const statusBadgeClass = (status: CompareStatus) => {
  switch (status) {
    case 'match':
      return 'badge badge-green';
    case 'less':
      return 'badge badge-yellow';
    case 'exceed':
      return 'badge badge-red';
    case 'missing':
      return 'badge badge-purple';
  }
};

const formatNum = (n: number) => n.toLocaleString('ko-KR');

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};
</script>
