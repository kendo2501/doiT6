// reduxToolKit/admissionSlice.js
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

/**
 * Thunk: gọi API xét tuyển đối tượng 6
 * payload phải theo đúng format backend xetTuyenDoiTuong6()
 * URL: thay BASE_URL theo server của bạn
 */
const BASE_URL = "http://10.106.41.96:3001"; // đổi lại cho đúng IP/PORT của bạn

export const submitAdmission = createAsyncThunk(
  "admission/submit",
  async (payload, { rejectWithValue }) => {
    try {
      const res = await fetch(`${BASE_URL}/api/xet-tuyen-doituong-6`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        return rejectWithValue(data?.error || "Yêu cầu không hợp lệ");
      }
      return data;
    } catch (err) {
      return rejectWithValue(err?.message || "Lỗi mạng");
    }
  }
);

const initialState = {
  status: "idle", // idle | loading | succeeded | failed
  result: null,   // dữ liệu trả về từ API
  error: null,
  // lưu lại 2 ô điểm cộng/ưu tiên để cộng sau khi có kết quả từ API
  extraPlus: 0,
  priority: 0,
};

const admissionSlice = createSlice({
  name: "admission",
  initialState,
  reducers: {
    setExtraPlus(state, action) {
      state.extraPlus = Number(action.payload) || 0;
    },
    setPriority(state, action) {
      state.priority = Number(action.payload) || 0;
    },
    clearAdmission(state) {
      state.status = "idle";
      state.result = null;
      state.error = null;
      state.extraPlus = 0;
      state.priority = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(submitAdmission.pending, (state) => {
        state.status = "loading";
        state.result = null;
        state.error = null;
      })
      .addCase(submitAdmission.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.result = action.payload;
      })
      .addCase(submitAdmission.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Gọi API thất bại";
      });
  },
});

export const { setExtraPlus, setPriority, clearAdmission } = admissionSlice.actions;

export const selectAdmission = (state) => state.admission;

export default admissionSlice.reducer;
