// backend/models/Biodata.js

const { ObjectId } = require("mongodb");

function createBiodataDocument(data) {
  return {
    _id: new ObjectId(),
    profileNumber: data.profileNumber,


    name: data.name,
    age: Number(data.age),
    diet: data.diet || "",

    income:
      data.income !== undefined &&
      data.income !== ""
        ? Number(data.income)
        : null,

    gender: data.gender || "",
    height: data.height || "",

    // ======================================================
    // PER-PROFILE BUTTON VISIBILITY
    // ======================================================

    showWhatsapp: data.showWhatsapp === true,
    showViewPdf: data.showViewPdf === true,
    showDownloadPdf: data.showDownloadPdf === true,

    city: data.city || "",
    state: data.state || "",

    education: data.education || "",
    occupation: data.occupation?.trim() || "Not specified",

    contactNumber: data.contactNumber || "",

    maritalStatus: data.maritalStatus || "",
    manglikStatus: data.manglikStatus || "",
    caste: data.caste || "",
    subCaste: data.subCaste || "",
    mulban: data.mulban || "",

    partnerPreference: data.partnerPreference || "",

    photo: data.photo,
    biodataPdf: data.biodataPdf,

    biodataFileMimeType:
      data.biodataFileMimeType || "application/pdf",

    biodataFileExtension:
      data.biodataFileExtension || "pdf",

    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

module.exports = {
  createBiodataDocument,
};
