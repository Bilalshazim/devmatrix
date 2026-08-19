const multer = require('multer');
const path = require('path');

function makeStorage(subfolder) {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, path.join(__dirname, '..', 'uploads', subfolder));
    },
    filename: (req, file, cb) => {
      const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      cb(null, `${unique}${path.extname(file.originalname)}`);
    }
  });
}

const revisionUpload = multer({
  storage: makeStorage('revisions'),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

const deliverableUpload = multer({
  storage: makeStorage('deliverables'),
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB
});

module.exports = { revisionUpload, deliverableUpload };
