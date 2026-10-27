import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { authenticate, AuthRequest } from '../middleware/auth';
import { DocumentModel } from '../models/Document';
import { Deal } from '../models/Deal';
import mongoose from 'mongoose';

const router = Router();
router.use(authenticate);

const MAX_SIZE_MB = parseInt(process.env.MAX_FILE_SIZE_MB || '25');
const uploadDir = path.resolve(process.env.UPLOAD_DIR || './uploads');

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});

const fileFilter = (_req: Express.Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowed = ['application/pdf', 'text/csv', 'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain'];
  if (allowed.includes(file.mimetype) || file.originalname.endsWith('.csv')) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF, CSV, and Excel files are allowed'));
  }
};

const upload = multer({
  storage,
  limits: { fileSize: MAX_SIZE_MB * 1024 * 1024 },
  fileFilter,
});

const getDocType = (mimeType: string, filename: string): 'pdf' | 'csv' | 'xlsx' | 'other' => {
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType === 'text/csv' || filename.endsWith('.csv')) return 'csv';
  if (mimeType.includes('spreadsheet') || filename.endsWith('.xlsx') || filename.endsWith('.xls')) return 'xlsx';
  return 'other';
};

const extractText = async (filePath: string, docType: string): Promise<string | undefined> => {
  try {
    if (docType === 'pdf') {
      const pdfParse = require('pdf-parse');
      const buffer = fs.readFileSync(filePath);
      const data = await pdfParse(buffer);
      return data.text?.substring(0, 50000); // Limit to 50k chars
    }
    if (docType === 'csv') {
      return fs.readFileSync(filePath, 'utf-8').substring(0, 50000);
    }
    if (docType === 'xlsx') {
      const XLSX = require('xlsx');
      const wb = XLSX.readFile(filePath);
      const texts: string[] = [];
      wb.SheetNames.forEach((name: string) => {
        const sheet = wb.Sheets[name];
        const csv = XLSX.utils.sheet_to_csv(sheet);
        texts.push(`Sheet: ${name}\n${csv}`);
      });
      return texts.join('\n\n').substring(0, 50000);
    }
  } catch (err) {
    console.error('Text extraction error:', err);
  }
  return undefined;
};

// POST /api/deals/:dealId/documents
router.post('/deals/:dealId/documents', upload.single('file'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.dealId)) {
      res.status(400).json({ success: false, error: 'Invalid deal ID' });
      return;
    }
    const deal = await Deal.findOne({ _id: req.params.dealId, owner: req.user!._id });
    if (!deal) {
      res.status(404).json({ success: false, error: 'Deal not found' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ success: false, error: 'No file uploaded' });
      return;
    }

    const docType = getDocType(req.file.mimetype, req.file.originalname);
    const doc = await DocumentModel.create({
      deal: deal._id,
      owner: req.user!._id,
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      documentType: docType,
      status: 'processing',
      filePath: req.file.path,
    });

    // Extract text asynchronously
    extractText(req.file.path, docType).then(async (text) => {
      if (text) {
        await DocumentModel.findByIdAndUpdate(doc._id, {
          extractedText: text,
          status: 'processed',
        });
      } else {
        await DocumentModel.findByIdAndUpdate(doc._id, { status: 'processed' });
      }
    }).catch(async (err) => {
      await DocumentModel.findByIdAndUpdate(doc._id, {
        status: 'failed',
        extractionError: err.message,
      });
    });

    res.status(201).json({ success: true, data: doc });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Upload failed' });
  }
});

// GET /api/deals/:dealId/documents
router.get('/deals/:dealId/documents', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.dealId)) {
      res.status(400).json({ success: false, error: 'Invalid deal ID' });
      return;
    }
    const deal = await Deal.findOne({ _id: req.params.dealId, owner: req.user!._id });
    if (!deal) {
      res.status(404).json({ success: false, error: 'Deal not found' });
      return;
    }
    const docs = await DocumentModel.find({ deal: deal._id }).sort('-createdAt');
    res.json({ success: true, data: docs });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch documents' });
  }
});

// GET /api/documents/:documentId
router.get('/documents/:documentId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.documentId)) {
      res.status(400).json({ success: false, error: 'Invalid document ID' });
      return;
    }
    const doc = await DocumentModel.findOne({ _id: req.params.documentId, owner: req.user!._id });
    if (!doc) {
      res.status(404).json({ success: false, error: 'Document not found' });
      return;
    }
    res.json({ success: true, data: doc });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch document' });
  }
});

// DELETE /api/documents/:documentId
router.delete('/documents/:documentId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.documentId)) {
      res.status(400).json({ success: false, error: 'Invalid document ID' });
      return;
    }
    const doc = await DocumentModel.findOneAndDelete({ _id: req.params.documentId, owner: req.user!._id });
    if (!doc) {
      res.status(404).json({ success: false, error: 'Document not found' });
      return;
    }
    // Delete file from disk
    if (fs.existsSync(doc.filePath)) {
      fs.unlinkSync(doc.filePath);
    }
    res.json({ success: true, message: 'Document deleted' });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to delete document' });
  }
});

export default router;
