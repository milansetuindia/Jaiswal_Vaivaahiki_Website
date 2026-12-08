const biodataFileTypes = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
};

function getBiodataExtension(mimetype) {
  return Object.hasOwn(biodataFileTypes, mimetype)
    ? biodataFileTypes[mimetype]
    : null;
}

module.exports = {
  getBiodataExtension,
};