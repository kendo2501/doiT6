// server.js
import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { xetTuyenDoiTuong6 } from './tinhHocLuc.js';


const app = express();
const PORT = 3001;

app.use(cors());
app.use(bodyParser.json());


app.post('/api/xet-tuyen-doituong-6', (req, res) => {
  try {
    const result = xetTuyenDoiTuong6(req.body);
    return res.status(200).json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Invalid input' });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Server đang chạy tại http://localhost:${PORT}`);
});
