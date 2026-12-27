// backend/controllers/biodataController.js

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { ObjectId } = require("mongodb");

const cloudinary = require("../config/cloudinary");

const {
  createBiodataDocument,
} = require("../models/Biodata");

const {
  calculateAge,
} = require("../utils/ageCalculator");

const {
  getBiodataExtension,
} = require("../utils/biodataFileTypes");

// ======================================================
// CLOUDINARY UPLOAD HELPER
// ======================================================

function uploadBufferToCloudinary(
  buffer,
  options
) {
  return new Promise((resolve, reject) => {
    const uploadStream =
      cloudinary.uploader.upload_stream(
        options,
        (error, result) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        }
      );

    uploadStream.end(buffer);
  });
}

// ======================================================
// DELETE CLOUDINARY FILE
// ======================================================



async function deleteCloudinaryFile(
  publicId,
  resourceType = "image",
  deliveryType = "upload"
) {
  if (!publicId) return;

  try {
    await cloudinary.uploader.destroy(
      publicId,
      {
        resource_type: resourceType,
        type: deliveryType,
      }
    );

    console.log(
      "Cloudinary file deleted:",
      publicId
    );
  } catch (error) {
    console.error(
      "Cloudinary deletion error:",
      error.message
    );
  }
}


// ======================================================
// DELETE OLD LOCAL FILE
// ======================================================
//
// This is kept temporarily so that any old biodata
// uploaded before Cloudinary migration can still be
// deleted correctly.
// ======================================================

async function deleteLegacyLocalFile(
  fileUrl,
  label
) {
  if (!fileUrl) {
    return;
  }

  // Only handle old local /uploads/... files.
  if (!fileUrl.startsWith("/uploads/")) {
    return;
  }

  const filename =
    path.basename(fileUrl);

  const filePath = path.join(
    __dirname,
    "../uploads",
    filename
  );

  try {
    await fs.promises.unlink(
      filePath
    );

    console.log(
      `Legacy ${label} deleted:`,
      filename
    );

  } catch (error) {

    if (error.code !== "ENOENT") {
      console.error(
        `Legacy ${label} deletion error:`,
        error.message
      );
    }
  }
}



// ======================================================
// CONVERT FORM VISIBILITY VALUES TO BOOLEAN
// ======================================================

function parseVisibility(value) {
  return value === true || value === "true";
}



// ======================================================
// UPLOAD BIODATA
// ======================================================

async function uploadBiodata(
  req,
  res
) {
  try {

    const db =
      req.app.locals.db;

    if (!db) {
      return res.status(500).json({
        success: false,
        message:
          "Database is not connected",
      });
    }

    const {
      name,
      age,
      dateOfBirth,
      timeOfBirth,
      placeOfBirth,
      rashiGan,
      rashi,
      gan,
      diet,
      income,
      gender,
      height,
      showWhatsapp,
      showViewPdf,
      showDownloadPdf,
      city,
      state,
      education,
      occupation,
      contactNumber,
      maritalStatus,
      manglikStatus,
      caste,
      subCaste,
      mulban,
      ajavar,
      nanavar,
      fatherOccupation,
      motherOccupation,
      siblings,
      aboutFamily,
      nativePlace,
      currentLocation,
      partnerPreference,
    } = req.body;

    const newOptionalFields = {
      dateOfBirth: 10,
      timeOfBirth: 5,
      placeOfBirth: 250,
      rashiGan: 250,
      rashi: 250,
      gan: 250,
      ajavar: 100,
      nanavar: 100,
      fatherOccupation: 250,
      motherOccupation: 250,
      siblings: 500,
      aboutFamily: 500,
      nativePlace: 250,
      currentLocation: 250,
    };

    for (const [field, maxLength] of Object.entries(newOptionalFields)) {
      const value = req.body[field];

      if (
        value !== undefined &&
        (
          typeof value !== "string" ||
          value.length > maxLength
        )
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid ${field}. Maximum ${maxLength} characters allowed.`,
        });
      }
    }

    if (
      dateOfBirth &&
      (
        !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) ||
        Number.isNaN(Date.parse(dateOfBirth)) ||
        new Date(dateOfBirth).toISOString().slice(0, 10) !== dateOfBirth ||
        new Date(dateOfBirth) > new Date()
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid date of birth.",
      });
    }

    if (
      timeOfBirth &&
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(timeOfBirth)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid time of birth.",
      });
    }

    if (
      mulban !== undefined &&
      (
        typeof mulban !== "string" ||
        mulban.length > 100
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Mulban must be within 100 characters",
      });
    }

    // ==================================================
    // VALIDATION
    // ==================================================

    const finalAge = dateOfBirth
      ? calculateAge(dateOfBirth)
      : String(age ?? "").trim() === ""
        ? null
        : Number(age);

    if (
      typeof name !== "string" ||
      !name.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Full Name is required.",
      });
    }

    if (
      typeof contactNumber !== "string" ||
      !/^\d{10}$/.test(contactNumber)
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid 10-digit WhatsApp number is required.",
      });
    }

    if (
      finalAge !== null &&
      (
        !Number.isInteger(finalAge) ||
        finalAge < 18 ||
        finalAge > 100
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Age must be between 18 and 100 years.",
      });
    }


    if (
      height &&
      !/^([3-8]) ft (1[01]|[0-9]) in$/.test(height)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid height format",
      });
    }


    if (
      !req.files ||
      !req.files.photo ||
      !req.files.biodataPdf
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Exactly one photo and one biodata document are required"
      });
    }

    const photo =
      req.files.photo[0];

    const biodataPdf =
      req.files.biodataPdf[0];

    // ==================================================
    // UNIQUE CLOUDINARY IDS
    // ==================================================

    const uniqueId =
      `${Date.now()}-${crypto.randomUUID()}`;

    // ==================================================
    // UPLOAD PHOTO TO CLOUDINARY
    // ==================================================

    const uploadedPhoto =
      await uploadBufferToCloudinary(
        photo.buffer,
        {
          folder:
            "jaiswal_vaivaahiki/photos",

          public_id: uniqueId,

          resource_type:
            "image",
        }
      );

    // ==================================================
    // UPLOAD PDF TO CLOUDINARY
    // ==================================================

    let uploadedPdf;

    try {

      uploadedPdf =
        await uploadBufferToCloudinary(
          biodataPdf.buffer,
          {
            folder:
              "jaiswal_vaivaahiki/pdfs",

            public_id:
              `${uniqueId}.${getBiodataExtension(
                biodataPdf.mimetype
              )}`,

            resource_type:
              "raw",
          }
        );

    } catch (pdfError) {

      // If PDF upload fails, remove
      // the photo that was already uploaded.

      await deleteCloudinaryFile(
        uploadedPhoto.public_id,
        "image"
      );

      throw pdfError;
    }


    // ======================================================
    // GENERATE UNIQUE PROFILE NUMBER
    // ======================================================

    const counter = await db
      .collection("counters")
      .findOneAndUpdate(
        { _id: "biodataProfileNumber" },
        {
          $inc: { sequence: 1 },
        },
        {
          returnDocument: "after",
        }
      );

    if (!counter) {
      throw new Error(
        "Profile number counter is not initialized."
      );
    }

    const profileNumber =
      `JV-${String(counter.sequence).padStart(3, "0")}`;


    // ==================================================
    // CREATE MONGODB DOCUMENT
    // ==================================================

    const document =
      createBiodataDocument({
        profileNumber,
        name,
        age: finalAge,
        dateOfBirth,
        timeOfBirth,
        placeOfBirth,
        rashiGan,
        rashi,
        gan,
        diet,
        gender,
        height,
        showWhatsapp: parseVisibility(showWhatsapp),
        showViewPdf: parseVisibility(showViewPdf),
        showDownloadPdf: parseVisibility(showDownloadPdf),
        income,
        city,
        state,
        education,
        occupation,
        contactNumber,
        maritalStatus,
        manglikStatus,
        caste,
        subCaste,
        mulban,
        ajavar,
        nanavar,
        fatherOccupation,
        motherOccupation,
        siblings,
        aboutFamily,
        nativePlace,
        currentLocation,
        partnerPreference,

        // Cloudinary URLs

        photo:
          uploadedPhoto.secure_url,

        biodataPdf:
          uploadedPdf.secure_url,

        biodataFileMimeType:
          biodataPdf.mimetype,

        biodataFileExtension:
          getBiodataExtension(biodataPdf.mimetype),
        });

    // ==================================================
    // SAVE CLOUDINARY PUBLIC IDS
    // ==================================================

    document.photoPublicId =
      uploadedPhoto.public_id;

    document.biodataPdfPublicId =
      uploadedPdf.public_id;

    document.createdAt =
      new Date();

    // ==================================================
    // INSERT INTO MONGODB
    // ==================================================

    try {

      const result =
        await db
          .collection("biodatas")
          .insertOne(document);

      return res.status(201).json({
        success: true,
        message:
          "Biodata uploaded successfully",
        id: result.insertedId,
        biodata: document,
      });

    } catch (databaseError) {

      // If MongoDB insertion fails,
      // remove both Cloudinary files.

      await deleteCloudinaryFile(
        uploadedPhoto.public_id,
        "image"
      );

      await deleteCloudinaryFile(
        uploadedPdf.public_id,
        "raw"
      );

      throw databaseError;
    }

  } catch (error) {

    console.error(
      "Upload biodata error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to upload biodata",
    });
  }
}

// ======================================================
// GET ALL BIODATAS
// ======================================================

async function getAllBiodatas(
  req,
  res
) {
  try {

    const db =
      req.app.locals.db;

    const biodatas =
      await db
        .collection("biodatas")
        .find({})
        .sort({
          createdAt: -1,
        })
        .toArray();

    res.json({
      success: true,
      count: biodatas.length,
      biodatas,
    });

  } catch (error) {

    console.error(
      "Get biodatas error:",
      error
    );

    res.status(500).json({
      success: false,
      message:
        "Failed to fetch biodatas",
    });
  }
}

// ======================================================
// GET BIODATA BY ID
// ======================================================

async function getBiodataById(
  req,
  res
) {
  try {

    const db =
      req.app.locals.db;

    if (
      !ObjectId.isValid(
        req.params.id
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid biodata ID",
      });
    }

    const biodata =
      await db
        .collection("biodatas")
        .findOne({
          _id: new ObjectId(
            req.params.id
          ),
        });

    if (!biodata) {
      return res.status(404).json({
        success: false,
        message:
          "Biodata not found",
      });
    }

    res.json({
      success: true,
      biodata,
    });

  } catch (error) {

    console.error(
      "Get biodata error:",
      error
    );

    res.status(500).json({
      success: false,
      message:
        "Failed to fetch biodata",
    });
  }
}



// ======================================================
// UPDATE / EDIT BIODATA
// ======================================================

async function updateBiodata(
  req,
  res
) {
  try {
    const db = req.app.locals.db;

    if (!db) {
      return res.status(500).json({
        success: false,
        message: "Database is not connected",
      });
    }

    const { id } = req.params;

    // ==================================================
    // VALIDATE ID
    // ==================================================

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid biodata ID",
      });
    }

    const objectId = new ObjectId(id);

    // ==================================================
    // FIND EXISTING BIODATA
    // ==================================================

    const existingBiodata =
      await db
        .collection("biodatas")
        .findOne({
          _id: objectId,
        });

    if (!existingBiodata) {
      return res.status(404).json({
        success: false,
        message: "Biodata not found",
      });
    }

    // ==================================================
    // GET FORM DATA
    // ==================================================

    const {
      name,
      age,
      dateOfBirth,
      timeOfBirth,
      placeOfBirth,
      rashiGan,
      rashi,
      gan,
      diet,
      income,
      gender,
      height,
      showWhatsapp,
      showViewPdf,
      showDownloadPdf,
      city,
      state,
      education,
      occupation,
      contactNumber,
      maritalStatus,
      manglikStatus,
      caste,
      subCaste,
      mulban,
      ajavar,
      nanavar,
      fatherOccupation,
      motherOccupation,
      siblings,
      aboutFamily,
      nativePlace,
      currentLocation,
      partnerPreference,
      } = req.body;


    const newOptionalFields = {
      dateOfBirth: 10,
      timeOfBirth: 5,
      placeOfBirth: 250,
      rashiGan: 250,
      rashi: 250,
      gan: 250,
      ajavar: 100,
      nanavar: 100,
      fatherOccupation: 250,
      motherOccupation: 250,
      siblings: 500,
      aboutFamily: 500,
      nativePlace: 250,
      currentLocation: 250,
    };

    for (const [field, maxLength] of Object.entries(newOptionalFields)) {
      const value = req.body[field];

      if (
        value !== undefined &&
        (
          typeof value !== "string" ||
          value.length > maxLength
        )
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid ${field}. Maximum ${maxLength} characters allowed.`,
        });
      }
    }

    if (
      dateOfBirth &&
      (
        !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) ||
        Number.isNaN(Date.parse(dateOfBirth)) ||
        new Date(dateOfBirth).toISOString().slice(0, 10) !== dateOfBirth ||
        new Date(dateOfBirth) > new Date()
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid date of birth.",
      });
    }

    if (
      timeOfBirth &&
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(timeOfBirth)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid time of birth.",
      });
    }

    if (
      mulban !== undefined &&
      (
        typeof mulban !== "string" ||
        mulban.length > 100
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Mulban must be within 100 characters",
      });
    }

    // ==================================================
    // VALIDATION
    // ==================================================

    const finalAge = dateOfBirth
      ? calculateAge(dateOfBirth)
      : String(age ?? "").trim() === ""
        ? null
        : Number(age);

    if (
      typeof name !== "string" ||
      !name.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Full Name is required.",
      });
    }

    if (
      typeof contactNumber !== "string" ||
      !/^\d{10}$/.test(contactNumber)
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid 10-digit WhatsApp number is required.",
      });
    }

    if (
      finalAge !== null &&
      (
        !Number.isInteger(finalAge) ||
        finalAge < 18 ||
        finalAge > 100
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Age must be between 18 and 100 years.",
      });
    }

    // ==================================================
    // HEIGHT VALIDATION
    // ==================================================

    if (
      height &&
      !/^([3-8]) ft (1[01]|[0-9]) in$/.test(height)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid height format",
      });
    }


    // ==================================================
    // BASIC DATA
    // ==================================================

    const updateData = {
      name,
      age: finalAge,

      dateOfBirth: dateOfBirth || "",
      timeOfBirth: timeOfBirth || "",
      placeOfBirth: placeOfBirth?.trim() || "",
      rashiGan:
        rashiGan?.trim() ??
        existingBiodata.rashiGan ??
        "",

      rashi:
        rashi?.trim() ??
        existingBiodata.rashi ??
        "",

      gan:
        gan?.trim() ??
        existingBiodata.gan ??
        "",

      diet: diet || "Not Specified",
      income:
        income !== undefined &&
        income !== ""
          ? Number(income)
          : null,
      gender: gender || "",
      height: height || "",

      // ======================================================
      // UPDATE BUTTON VISIBILITY
      // ======================================================

      showWhatsapp: parseVisibility(showWhatsapp),
      showViewPdf: parseVisibility(showViewPdf),
      showDownloadPdf: parseVisibility(showDownloadPdf),


      city: city || "",
      state: state || "",
      education: education || "",
      occupation: occupation?.trim() || "Not specified",
      contactNumber: contactNumber || "",
      maritalStatus: maritalStatus || "Unmarried",
      manglikStatus: manglikStatus || "Not Specified",
      caste: caste || "",
      subCaste: subCaste || "",
      mulban: mulban || "",

      ajavar:
        (ajavar ?? existingBiodata.ajavar)?.trim() || "",

      nanavar:
        (nanavar ?? existingBiodata.nanavar)?.trim() || "",

      fatherOccupation:
        (fatherOccupation ?? existingBiodata.fatherOccupation)?.trim() || "",

      motherOccupation:
        (motherOccupation ?? existingBiodata.motherOccupation)?.trim() || "",

      siblings:
       (siblings ?? existingBiodata.siblings)?.trim() || "",

      aboutFamily:
        (aboutFamily ?? existingBiodata.aboutFamily)?.trim() || "",

      nativePlace:
        (nativePlace ?? existingBiodata.nativePlace)?.trim() || "",

      currentLocation:
        (currentLocation ?? existingBiodata.currentLocation)?.trim() || "",

      partnerPreference: partnerPreference || "",
      updatedAt: new Date(),
    };

    // ==================================================
    // TRACK NEW CLOUDINARY FILES
    // ==================================================
    //
    // If MongoDB update fails, these newly uploaded
    // files will be deleted.
    //
    // ==================================================

    let newPhoto = null;
    let newPdf = null;

    // ==================================================
    // UPLOAD NEW PHOTO
    // ==================================================

    if (
      req.files &&
      req.files.photo &&
      req.files.photo.length > 0
    ) {
      const photo =
        req.files.photo[0];

      const uniquePhotoId =
        `${Date.now()}-${crypto.randomUUID()}`;

      try {
        newPhoto =
          await uploadBufferToCloudinary(
            photo.buffer,
            {
              folder:
                "jaiswal_vaivaahiki/photos",

              public_id:
                uniquePhotoId,

              resource_type:
                "image",
            }
          );

        updateData.photo =
          newPhoto.secure_url;

        updateData.photoPublicId =
          newPhoto.public_id;

      } catch (photoError) {
        console.error(
          "New photo upload failed:",
          photoError
        );

        return res.status(500).json({
          success: false,
          message:
            "Failed to upload new photo",
        });
      }
    }

    // ==================================================
    // UPLOAD NEW PDF
    // ==================================================

    if (
      req.files &&
      req.files.biodataPdf &&
      req.files.biodataPdf.length > 0
    ) {
      const pdf =
        req.files.biodataPdf[0];

      const uniquePdfId =
        `${Date.now()}-${crypto.randomUUID()}`;

      try {
        newPdf =
          await uploadBufferToCloudinary(
            pdf.buffer,
            {
              folder:
                "jaiswal_vaivaahiki/pdfs",

              public_id: `${uniquePdfId}.${getBiodataExtension(pdf.mimetype)}`,


              resource_type: "raw",

              type:
                existingBiodata.submissionSource === "user"
                  ? "authenticated"
                  : "upload",

            }
          );

        updateData.biodataPdf =
          newPdf.secure_url;

        updateData.biodataPdfPublicId =
          newPdf.public_id;

        updateData.biodataFileMimeType =
          pdf.mimetype;

        updateData.biodataFileExtension =
          getBiodataExtension(pdf.mimetype);

        updateData.biodataPdfType =
          existingBiodata.submissionSource === "user"
            ? "authenticated"
            : "upload";


      } catch (pdfError) {
        console.error(
          "New PDF upload failed:",
          pdfError
        );

        // ==============================================
        // PDF FAILED
        // Delete newly uploaded photo if one exists.
        // Old files remain untouched.
        // ==============================================

        if (newPhoto) {
          await deleteCloudinaryFile(
            newPhoto.public_id,
            "image"
          );
        }

        return res.status(500).json({
          success: false,
          message:
            "Failed to upload new biodata document"
        });
      }
    }

    // ==================================================
    // UPDATE MONGODB FIRST
    // ==================================================
    //
    // IMPORTANT:
    // Old Cloudinary files are NOT deleted yet.
    //
    // ==================================================

    try {
      const updateResult =
        await db
          .collection("biodatas")
          .updateOne(
            {
              _id: objectId,
            },
            {
              $set: updateData,
            }
          );

      if (
        updateResult.matchedCount === 0
      ) {
        throw new Error(
          "Biodata could not be updated in database"
        );
      }

    } catch (databaseError) {

      console.error(
        "MongoDB update failed:",
        databaseError
      );

      // ==============================================
      // DATABASE UPDATE FAILED
      //
      // Delete ONLY the newly uploaded files.
      //
      // Old files are still safe.
      // ==============================================

      if (newPhoto) {
        await deleteCloudinaryFile(
          newPhoto.public_id,
          "image"
        );
      }

      if (newPdf) {
        await deleteCloudinaryFile(
          newPdf.public_id,
          "raw",
          existingBiodata.submissionSource === "user"
            ? "authenticated"
            : "upload"
        );
      }

      return res.status(500).json({
        success: false,
        message:
          "Failed to update biodata",
      });
    }

    // ==================================================
    // MONGODB UPDATE SUCCEEDED
    // ==================================================
    //
    // NOW it is safe to remove the old files.
    //
    // ==================================================

    // ==================================================
    // DELETE OLD PHOTO
    // ==================================================

    if (newPhoto) {

      if (
        existingBiodata.photoPublicId
      ) {
        await deleteCloudinaryFile(
          existingBiodata.photoPublicId,
          "image"
        );
      } else {
        await deleteLegacyLocalFile(
          existingBiodata.photo,
          "photo"
        );
      }
    }

    // ==================================================
    // DELETE OLD PDF
    // ==================================================

    if (newPdf) {

      if (
        existingBiodata.biodataPdfPublicId
      ) {

        await deleteCloudinaryFile(
          existingBiodata.biodataPdfPublicId,
          "raw",
          existingBiodata.biodataPdfType || "upload"
        );

      } else {
        await deleteLegacyLocalFile(
          existingBiodata.biodataPdf,
          "PDF"
        );
      }
    }

    // ==================================================
    // GET UPDATED BIODATA
    // ==================================================

    const updatedBiodata =
      await db
        .collection("biodatas")
        .findOne({
          _id: objectId,
        });

    // ==================================================
    // SUCCESS
    // ==================================================

    return res.json({
      success: true,
      message:
        "Biodata updated successfully",
      biodata:
        updatedBiodata,
    });

  } catch (error) {

    console.error(
      "Update biodata error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to update biodata",
    });
  }
}





// ======================================================
// DELETE BIODATA
// ======================================================

async function deleteBiodata(
  req,
  res
) {
  try {

    const db =
      req.app.locals.db;

    if (!db) {
      return res.status(500).json({
        success: false,
        message:
          "Database is not connected",
      });
    }

    const { id } =
      req.params;

    if (
      !ObjectId.isValid(id)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid biodata ID",
      });
    }

    // ==================================================
    // FIND BIODATA
    // ==================================================

    const biodata =
      await db
        .collection("biodatas")
        .findOne({
          _id: new ObjectId(id),
        });

    if (!biodata) {
      return res.status(404).json({
        success: false,
        message:
          "Biodata not found",
      });
    }

    // ==================================================
    // DELETE PHOTO
    // ==================================================

    if (
      biodata.photoPublicId
    ) {

      await deleteCloudinaryFile(
        biodata.photoPublicId,
        "image"
      );

    } else {

      // Support old locally stored biodata
      await deleteLegacyLocalFile(
        biodata.photo,
        "photo"
      );
    }

    // ==================================================
    // DELETE PDF
    // ==================================================

    if (
      biodata.biodataPdfPublicId
    ) {


      await deleteCloudinaryFile(
        biodata.biodataPdfPublicId,
        "raw",
        biodata.biodataPdfType || "upload"
      );


    } else {

      // Support old locally stored biodata
      await deleteLegacyLocalFile(
        biodata.biodataPdf,
        "PDF"
      );
    }

    // ==================================================
    // DELETE MONGODB DOCUMENT
    // ==================================================

    await db
      .collection("biodatas")
      .deleteOne({
        _id: new ObjectId(id),
      });

      await db
        .collection("adminRemarks")
        .deleteMany({
          biodataId: new ObjectId(id),
        });


    return res.json({
      success: true,
      message:
        "Biodata, photo and PDF deleted successfully",
    });

  } catch (error) {

    console.error(
      "Delete biodata error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to delete biodata",
    });
  }
}






// ======================================================
// EXPORT
// ======================================================

module.exports = {
  uploadBiodata,
  getAllBiodatas,
  getBiodataById,
  deleteBiodata,
  updateBiodata,

};
