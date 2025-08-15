// xetTuyenDoiTuong6.js

/** --------- Helpers --------- **/

const isNumberInRange = (x, min = 0, max = 10) =>
  typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max;

function pickEnglishIndexOrMax(optionalIndex, values, maxCount) {
  if (optionalIndex && Number.isInteger(optionalIndex) && optionalIndex >= 1 && optionalIndex <= maxCount) {
    return optionalIndex - 1; // 0-based
  }
  let idx = 0;
  for (let i = 1; i < values.length; i++) {
    if (values[i] > values[idx]) idx = i;
  }
  return idx;
}

function round2(x) {
  return Math.round(x * 100) / 100;
}

function checkEnglishCert(cert = {}) {
  const {
    ielts,          // >= 6.5
    toefl_ibt,      // >= 79
    pte,            // >= 58
    cambridge,      // >= 176
    ae5             // 'đạt' | 'dat' | true
  } = cert || {};

  const okIELTS = typeof ielts === 'number' && ielts >= 6.5;
  const okTOEFL = typeof toefl_ibt === 'number' && toefl_ibt >= 79;
  const okPTE   = typeof pte === 'number' && pte >= 58;
  const okCam   = typeof cambridge === 'number' && cambridge >= 176;
  const okAE5   = (typeof ae5 === 'string' && ['đạt','dat'].includes(ae5.trim().toLowerCase()))
               || ae5 === true;

  return okIELTS || okTOEFL || okPTE || okCam || okAE5;
}

function assertScore0to10(label, x) {
  if (!isNumberInRange(x, 0, 10)) {
    throw new Error(`"${label}" phải là số trong khoảng 0..10`);
  }
}


export function xetTuyenDoiTuong6(payload = {}) {
  const {
    toHopCoTiengAnh = false,

    englishOptionalIndexTranscript, 
    englishOptionalIndexExam,       

    // Giữ nguyên kiểu cũ (nếu có)
    cert: certObj,

    // NEW: chấp nhận field đơn lẻ ngay ở root (chỉ cần 1 field là đủ)
    ielts,
    toefl_ibt,
    pte,
    cambridge,
    ae5,

    transcript = {
      g10: { bb1: null, bb2: null, tc1: null, tc2: null, tc3: null },
      g11: { bb1: null, bb2: null, tc1: null, tc2: null, tc3: null },
      g12: { bb1: null, bb2: null, tc1: null, tc2: null, tc3: null },
    },

    exam = { bb1: null, bb2: null, tc1: null, tc2: null },
  } = payload;

  // ---- Hợp nhất chứng chỉ: ưu tiên object cert nếu có, nếu không dùng các field đơn lẻ ----
  const directCert = { ielts, toefl_ibt, pte, cambridge, ae5 };
  const mergedCert = { ...directCert, ...(certObj || {}) }; // certObj (nếu có) sẽ ghi đè field đơn

  // ---- Validate học bạ 0..10 ----
  ['g10', 'g11', 'g12'].forEach((g) => {
    const { bb1, bb2, tc1, tc2, tc3 } = transcript[g] || {};
    assertScore0to10(`${g}.bb1`, bb1);
    assertScore0to10(`${g}.bb2`, bb2);
    assertScore0to10(`${g}.tc1`, tc1);
    assertScore0to10(`${g}.tc2`, tc2);
    assertScore0to10(`${g}.tc3`, tc3);
  });

  // ---- Validate điểm thi 0..10 ----
  assertScore0to10(`exam.bb1`, exam.bb1);
  assertScore0to10(`exam.bb2`, exam.bb2);
  assertScore0to10(`exam.tc1`, exam.tc1);
  assertScore0to10(`exam.tc2`, exam.tc2);

  // 1) Điều kiện tiếng Anh (chỉ cần 1 chứng chỉ đạt)
  const englishOK = checkEnglishCert(mergedCert);

  // 2) TB cả năm lớp 12 (5 môn) ≥ 8.0
  const g12 = transcript.g12;
  const g12Optionals = [g12.tc1, g12.tc2, g12.tc3];

  if (toHopCoTiengAnh) {
    const idx12 = pickEnglishIndexOrMax(englishOptionalIndexTranscript, g12Optionals, 3);
    g12Optionals[idx12] = 10; // Quy đổi tiếng Anh = 10 trong học bạ lớp 12
  }

  const avg12_5mon = (g12.bb1 + g12.bb2 + g12Optionals[0] + g12Optionals[1] + g12Optionals[2]) / 5;
  const avg12OK = avg12_5mon >= 8.0;

  if (!englishOK || !avg12OK) {
  let msg;
  if (!englishOK && !avg12OK) {
    msg = 'Chứng chỉ tiếng Anh không đủ điều kiện và điểm học bạ lớp 12 không đủ điều kiện (yêu cầu TB cả năm lớp 12 ≥ 8.0) để xét tuyển đối tượng 6.';
  } else if (!englishOK) {
    msg = 'Chứng chỉ tiếng Anh không đủ điều kiện để xét tuyển đối tượng 6.';
  } else {
    msg = 'Điểm học bạ lớp 12 không đủ điều kiện để xét tuyển đối tượng 6 (yêu cầu TB cả năm lớp 12 ≥ 8.0).';
  }

  return {
    eligible: false,
    reason: {
      englishOK,
      avg12OK,
      avg12: round2(avg12_5mon),
    },
    message: msg,
  };
}

  // ---- ĐỦ điều kiện → tính Điểm học lực ----
  function tbToHopLop({ bb1, bb2, tc1, tc2, tc3 }) {
    const opts = [tc1, tc2, tc3];
    const chosen = toHopCoTiengAnh ? 10 : Math.max(...opts);
    return (bb1 + bb2 + chosen) / 3;
  }

  const tb10 = tbToHopLop(transcript.g10);
  const tb11 = tbToHopLop(transcript.g11);
  const tb12 = tbToHopLop(transcript.g12);

  const diemHocTHPTQuyDoi = ((tb10 + tb11 + tb12) / 3) * 10;

  // Điểm TNTHPT quy đổi: bb1 + bb2 + 1 tự chọn
  const examOptionals = [exam.tc1, exam.tc2];
  const idxExam = pickEnglishIndexOrMax(englishOptionalIndexExam, examOptionals, 2);
  const optionalChosenExam = toHopCoTiengAnh ? 10 : examOptionals[idxExam];

  const tong3MonExam = exam.bb1 + exam.bb2 + optionalChosenExam;
  const diemTNTHPTQuyDoi = (tong3MonExam / 3) * 10;

  const diemHocLuc = 0.2 * diemHocTHPTQuyDoi + 0.8 * diemTNTHPTQuyDoi;

  return {
    eligible: true,
    message: 'Đủ điều kiện xét tuyển đối tượng 6 và đã tính Điểm học lực.',
    conditions: {
      englishOK,
      avg12OK,
      avg12: round2(avg12_5mon),
    },
    details: {
      toHopCoTiengAnh: !!toHopCoTiengAnh,
      tb10: round2(tb10),
      tb11: round2(tb11),
      tb12: round2(tb12),
      diemHocTHPTQuyDoi: round2(diemHocTHPTQuyDoi),
      diemTNTHPTQuyDoi: round2(diemTNTHPTQuyDoi),
      tong3MonThiDuocChon: round2(tong3MonExam),
    },
    result: {
      diemHocLuc: round2(diemHocLuc),
    },
  };
}
