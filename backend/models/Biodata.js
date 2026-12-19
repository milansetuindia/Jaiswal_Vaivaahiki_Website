// backend/models/Biodata.js

const { ObjectId } = require("mongodb");

function createBiodataDocument(data) {
  return {
    _id: new ObjectId(),
    profileNumber: data.profileNumber,


    name: data.name,
    age: Number(data.age),

    dateOfBirth: data.dateOfBirth || "",
    timeOfBirth: data.timeOfBirth || "",
    placeOfBirth: data.placeOfBirth?.trim() || "",
    rashiGan: data.rashiGan?.trim() || "",
    rashi: data.rashi?.trim() || "",
    gan: data.gan?.trim() || "",

    diet: data.diet || "Not Specified",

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

    maritalStatus: data.maritalStatus || "Unmarried",
    manglikStatus: data.manglikStatus || "Not Specified",
    caste: data.caste || "",
    subCaste: data.subCaste || "",
    mulban: data.mulban || "",

    aboutFamily: data.aboutFamily?.trim() || "",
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
