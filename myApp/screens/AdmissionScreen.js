// screens/AdmissionScreen.js
import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Switch,
  Alert,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import { useDispatch, useSelector } from "react-redux";
import {
  submitAdmission,
  selectAdmission,
  setExtraPlus,
  setPriority,
  clearAdmission,
} from "../reduxToolKit/admissionSlice";

/** Helpers */
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const keyStyle = { width: 88 };

export default function AdmissionScreen() {
  const dispatch = useDispatch();
  const { status, result, error, extraPlus, priority } = useSelector(selectAdmission);



  // 1) Chứng chỉ
  const [certType, setCertType] = useState("ielts"); // ielts|toefl_ibt|pte|cambridge|ae5
  const [cert, setCert] = useState({
    ielts: "",
    toefl_ibt: "",
    pte: "",
    cambridge: "",
    ae5: "", // nhập 'đạt' / 'dat' (không phân biệt hoa thường) hoặc true
  });

  const CERT_META = {
  ielts:      { label: "IELTS (Academic)", keyboardType: "decimal-pad", placeholder: "Ví dụ: 6.5" },
  toefl_ibt:  { label: "TOEFL iBT",        keyboardType: "number-pad",  placeholder: "Ví dụ: 79" },
  pte:        { label: "Pearson PTE",      keyboardType: "number-pad",  placeholder: "Ví dụ: 58" },
  cambridge:  { label: "Cambridge C1A/C2P",keyboardType: "number-pad",  placeholder: "Ví dụ: 176" },
  ae5:        { label: "UTS College AE5",  keyboardType: "default",     placeholder: "Nhập 'đạt' / 'dat' / true" },
};


  // 2) Học bạ lớp 10/11/12: bb1, bb2, tc1, tc2, tc3
  const [g10, setG10] = useState({ bb1: "", bb2: "", tc1: "", tc2: "", tc3: "" });
  const [g11, setG11] = useState({ bb1: "", bb2: "", tc1: "", tc2: "", tc3: "" });
  const [g12, setG12] = useState({ bb1: "", bb2: "", tc1: "", tc2: "", tc3: "" });

  // 3) Kết quả TNTHPT: bb1, bb2, tc1, tc2
  const [exam, setExam] = useState({ bb1: "", bb2: "", tc1: "", tc2: "" });

  // 4) Tổ hợp có tiếng Anh + vị trí môn tự chọn là tiếng Anh (nếu muốn chỉ định)
  const [toHopCoTiengAnh, setToHopCoTiengAnh] = useState(false);
  const [englishOptionalIndexTranscript, setIdxTranscript] = useState(""); // 1..3
  const [englishOptionalIndexExam, setIdxExam] = useState(""); // 1..2

  // 5) Ô điểm cộng & ưu tiên
  const [plus, setPlus] = useState("");
  const [prio, setPrio] = useState("");

  // đồng bộ redux (để cộng sau khi có kết quả)
  const onChangePlus = (v) => {
    setPlus(v);
    dispatch(setExtraPlus(Number(v) || 0));
  };
  const onChangePrio = (v) => {
    setPrio(v);
    dispatch(setPriority(Number(v) || 0));
  };

  const selectedCertReadable = useMemo(() => {
    switch (certType) {
      case "ielts": return "IELTS (Academic)";
      case "toefl_ibt": return "TOEFL iBT";
      case "pte": return "Pearson PTE";
      case "cambridge": return "Cambridge C1A/C2P";
      case "ae5": return "UTS College AE5";
      default: return "Chứng chỉ";
    }
  }, [certType]);

  /** Build payload theo đúng backend xetTuyenDoiTuong6 */
  const buildPayload = () => {
    const payload = {
      toHopCoTiengAnh,
      // Nếu có nhập vị trí môn TA trong 5 môn học bạ hoặc 3 môn thi:
      englishOptionalIndexTranscript: englishOptionalIndexTranscript ? Number(englishOptionalIndexTranscript) : undefined,
      englishOptionalIndexExam: englishOptionalIndexExam ? Number(englishOptionalIndexExam) : undefined,

      // CHỨNG CHỈ (nhận cả object cert hoặc field lẻ)
      cert: {
        ielts: num(cert.ielts),
        toefl_ibt: num(cert.toefl_ibt),
        pte: num(cert.pte),
        cambridge: num(cert.cambridge),
        // ae5 cho phép 'đạt'/'dat'/true
        ae5: typeof cert.ae5 === "string" ? cert.ae5 : (cert.ae5 ? true : undefined),
      },

      // HỌC BẠ (0..10)
      transcript: {
        g10: {
          bb1: num(g10.bb1), bb2: num(g10.bb2),
          tc1: num(g10.tc1), tc2: num(g10.tc2), tc3: num(g10.tc3)
        },
        g11: {
          bb1: num(g11.bb1), bb2: num(g11.bb2),
          tc1: num(g11.tc1), tc2: num(g11.tc2), tc3: num(g11.tc3)
        },
        g12: {
          bb1: num(g12.bb1), bb2: num(g12.bb2),
          tc1: num(g12.tc1), tc2: num(g12.tc2), tc3: num(g12.tc3)
        },
      },

      // ĐIỂM THI (0..10)
      exam: {
        bb1: num(exam.bb1),
        bb2: num(exam.bb2),
        tc1: num(exam.tc1),
        tc2: num(exam.tc2),
      },
    };
    return payload;
  };

  const onSubmit = async () => {
    // validate nhanh vài ô chính (backend sẽ validate 0..10 chi tiết)
    // cert: nếu đang chọn AE5 thì gợi ý nhập "đạt/dat"
    if (certType === "ae5" && !String(cert.ae5 || "").trim()) {
      Alert.alert("Thiếu thông tin", "Nhập UTS College AE5: 'đạt' / 'dat' (hoặc gõ true).");
      return;
    }

    const payload = buildPayload();
    dispatch(submitAdmission(payload));
  };

  const onReset = () => {
    dispatch(clearAdmission());
    setCert({ ielts: "", toefl_ibt: "", pte: "", cambridge: "", ae5: "" });
    setG10({ bb1: "", bb2: "", tc1: "", tc2: "", tc3: "" });
    setG11({ bb1: "", bb2: "", tc1: "", tc2: "", tc3: "" });
    setG12({ bb1: "", bb2: "", tc1: "", tc2: "", tc3: "" });
    setExam({ bb1: "", bb2: "", tc1: "", tc2: "" });
    setToHopCoTiengAnh(false);
    setIdxTranscript("");
    setIdxExam("");
    setPlus("");
    setPrio("");
  };

  const finalScore = useMemo(() => {
    const base = Number(result?.result?.diemHocLuc || 0);
    return (base + Number(extraPlus || 0) + Number(priority || 0)).toFixed(2);
  }, [result, extraPlus, priority]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Xét tuyển đối tượng 6</Text>

      {/* PICKER chọn loại chứng chỉ */}
     <View style={styles.card}>
  <Text style={styles.sectionTitle}>Chứng chỉ tiếng Anh</Text>

  {/* Picker chọn loại chứng chỉ */}
  <View style={styles.row}>
    <Text style={[styles.label, { width: 88 }]}>Loại</Text>
    <View style={[styles.flex1, styles.pickerWrap]}>
      <Picker selectedValue={certType} onValueChange={(v) => setCertType(v)}>
        <Picker.Item label="IELTS (Academic)" value="ielts" />
        <Picker.Item label="TOEFL iBT" value="toefl_ibt" />
        <Picker.Item label="Pearson PTE" value="pte" />
        <Picker.Item label="Cambridge C1A/C2P" value="cambridge" />
        <Picker.Item label="UTS College AE5" value="ae5" />
      </Picker>
    </View>
  </View>

  {/* Chỉ hiển thị 1 ô nhập tương ứng với loại đang chọn */}
  <Field
    label={CERT_META[certType].label}
    value={cert[certType]}
    onChange={(v) => setCert(s => ({ ...s, [certType]: v }))}
    keyboardType={CERT_META[certType].keyboardType}
    placeholder={CERT_META[certType].placeholder}
  />

  <Text style={styles.note}>
    * Điều kiện: IELTS ≥ 6.5, TOEFL iBT ≥ 79, PTE ≥ 58, Cambridge ≥ 176, hoặc AE5: Đạt.
  </Text>
</View>


      {/* HỌC BẠ */}
      <TranscriptBlock title="Học bạ lớp 12 (5 ô)" value={g12} onChange={setG12} />
      <TranscriptBlock title="Học bạ lớp 11 (5 ô)" value={g11} onChange={setG11} />
      <TranscriptBlock title="Học bạ lớp 10 (5 ô)" value={g10} onChange={setG10} />

      {/* Điểm thi TNTHPT */}
      <View className="card" style={styles.card}>
        <Text style={styles.sectionTitle}>Điểm thi TNTHPT (4 ô)</Text>
        <Field label="BB1" value={exam.bb1} onChange={(v) => setExam(s => ({ ...s, bb1: v }))} keyboardType="decimal-pad" />
        <Field label="BB2" value={exam.bb2} onChange={(v) => setExam(s => ({ ...s, bb2: v }))} keyboardType="decimal-pad" />
        <Field label="TC1" value={exam.tc1} onChange={(v) => setExam(s => ({ ...s, tc1: v }))} keyboardType="decimal-pad" />
        <Field label="TC2" value={exam.tc2} onChange={(v) => setExam(s => ({ ...s, tc2: v }))} keyboardType="decimal-pad" />
      </View>

      {/* Tổ hợp có tiếng Anh */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Tổ hợp có tiếng Anh</Text>
        <View style={styles.row}>
          <Text style={[styles.label, keyStyle]}>Có TA?</Text>
          <Switch value={toHopCoTiengAnh} onValueChange={setToHopCoTiengAnh} />
        </View>

        <Text style={styles.note}>
          * Nếu tổ hợp có môn Tiếng Anh, điểm TA được quy đổi 10 trong học bạ/thi.
          Bạn có thể chỉ định vị trí môn tự chọn là TA (không bắt buộc).
        </Text>

        <View style={styles.row}>
          <Text style={[styles.label, keyStyle]}>Vị trí tự chọn (HB)</Text>
          <View style={[styles.flex1, styles.pickerWrap]}>
            <Picker
              enabled={toHopCoTiengAnh}
              selectedValue={englishOptionalIndexTranscript}
              onValueChange={(v) => setIdxTranscript(v)}
            >
              <Picker.Item label="(mặc định)" value="" />
              <Picker.Item label="tc1" value="1" />
              <Picker.Item label="tc2" value="2" />
              <Picker.Item label="tc3" value="3" />
            </Picker>
          </View>
        </View>

        <View style={styles.row}>
          <Text style={[styles.label, keyStyle]}>Vị trí tự chọn (Thi)</Text>
          <View style={[styles.flex1, styles.pickerWrap]}>
            <Picker
              enabled={toHopCoTiengAnh}
              selectedValue={englishOptionalIndexExam}
              onValueChange={(v) => setIdxExam(v)}
            >
              <Picker.Item label="(mặc định)" value="" />
              <Picker.Item label="tc1" value="1" />
              <Picker.Item label="tc2" value="2" />
            </Picker>
          </View>
        </View>
      </View>

      {/* Điểm cộng / ưu tiên */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Điểm cộng & ưu tiên</Text>
        <Field label="Điểm cộng" value={plus} onChange={onChangePlus} keyboardType="decimal-pad" />
        <Field label="Điểm ưu tiên" value={prio} onChange={onChangePrio} keyboardType="decimal-pad" />
        <Text style={styles.note}>* Hai giá trị này sẽ được cộng thêm vào Điểm học lực trả về từ API.</Text>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={onSubmit} disabled={status === "loading"}>
          {status === "loading" ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Tính kết quả</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.btnGhost]} onPress={onReset}>
          <Text style={[styles.btnText, { color: "#111" }]}>Làm lại</Text>
        </TouchableOpacity>
      </View>

      {/* Kết quả */}
      <View style={styles.resultBox}>
        {status === "failed" && <Text style={styles.errorText}>❌ {error}</Text>}
        {result && (
          <>
            <Text style={styles.resultTitle}>Kết quả</Text>
            <Text>Điều kiện tiếng Anh: {result?.conditions?.englishOK ? "Đạt" : "Không đạt"}</Text>
            <Text>TB lớp 12 (5 môn): {result?.conditions?.avg12}</Text>
            <Text>Điểm học lực (API): {result?.result?.diemHocLuc?.toFixed ? result.result.diemHocLuc.toFixed(2) : result.result.diemHocLuc}</Text>
            <Text>+ Điểm cộng: {Number(extraPlus).toFixed(2)}</Text>
            <Text>+ Điểm ưu tiên: {Number(priority).toFixed(2)}</Text>
            <Text style={styles.finalScore}>⇒ Điểm xét tuyển: {finalScore}</Text>
            {result?.message ? <Text style={styles.note}>{result.message}</Text> : null}

            {/* Thông tin chi tiết (nếu cần) */}
            {result?.details && (
              <View style={{ marginTop: 8 }}>
                <Text style={styles.sectionTitleSmall}>Chi tiết (tham khảo)</Text>
                <Text>TB lớp 10: {result.details.tb10}</Text>
                <Text>TB lớp 11: {result.details.tb11}</Text>
                <Text>TB lớp 12: {result.details.tb12}</Text>
                <Text>Điểm THPT quy đổi: {result.details.diemHocTHPTQuyDoi}</Text>
                <Text>Điểm TNTHPT quy đổi: {result.details.diemTNTHPTQuyDoi}</Text>
              </View>
            )}
          </>
        )}
      </View>

      <View style={{ height: 48 }} />
    </ScrollView>
  );
}

/** ----- Reusable small components ----- */

function Field({ label, value, onChange, keyboardType = "default" }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.label, keyStyle]}>{label}</Text>
      <TextInput
        style={[styles.flex1, styles.input]}
        value={String(value ?? "")}
        onChangeText={onChange}
        keyboardType={keyboardType}
        placeholder="Nhập..."
        placeholderTextColor="#999"
      />
    </View>
  );
}

function TranscriptBlock({ title, value, onChange }) {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Field label="BB1" value={value.bb1} onChange={(v) => onChange((s) => ({ ...s, bb1: v }))} keyboardType="decimal-pad" />
      <Field label="BB2" value={value.bb2} onChange={(v) => onChange((s) => ({ ...s, bb2: v }))} keyboardType="decimal-pad" />
      <Field label="TC1" value={value.tc1} onChange={(v) => onChange((s) => ({ ...s, tc1: v }))} keyboardType="decimal-pad" />
      <Field label="TC2" value={value.tc2} onChange={(v) => onChange((s) => ({ ...s, tc2: v }))} keyboardType="decimal-pad" />
      <Field label="TC3" value={value.tc3} onChange={(v) => onChange((s) => ({ ...s, tc3: v }))} keyboardType="decimal-pad" />
      <Text style={styles.note}>* Điểm 0..10</Text>
    </View>
  );
}

/** ----- Styles ----- */
const styles = StyleSheet.create({
  container: { padding: 16 },
  title: { fontSize: 20, fontWeight: "700", marginBottom: 12 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  sectionTitle: { fontSize: 16, fontWeight: "700", marginBottom: 8 },
  sectionTitleSmall: { fontSize: 14, fontWeight: "700", marginTop: 4, marginBottom: 4 },
  row: { flexDirection: "row", alignItems: "center", marginBottom: 8, gap: 8 },
  label: { fontSize: 14, color: "#111" },
  input: {
    borderWidth: 1, borderColor: "#d1d5db", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8,
  },
  pickerWrap: {
    borderWidth: 1, borderColor: "#d1d5db", borderRadius: 10, overflow: "hidden",
  },
  flex1: { flex: 1 },
  note: { fontSize: 12, color: "#6b7280", marginTop: 4 },
  actions: { flexDirection: "row", gap: 12, marginTop: 8, marginBottom: 8 },
  btn: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, alignItems: "center", justifyContent: "center", flex: 1 },
  btnPrimary: { backgroundColor: "#111827" },
  btnGhost: { backgroundColor: "#f3f4f6" },
  btnText: { color: "#fff", fontWeight: "700" },
  resultBox: {
    backgroundColor: "#f9fafb", borderRadius: 14, padding: 12, borderWidth: 1, borderColor: "#e5e7eb",
  },
  finalScore: { marginTop: 8, fontSize: 18, fontWeight: "800" },
  errorText: { color: "#b91c1c", marginBottom: 6 },
});
