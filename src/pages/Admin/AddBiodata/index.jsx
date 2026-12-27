// src/pages/Admin/AddBiodata/index.jsx


import { useState } from "react";
import { adminFetch } from "../../../utils/adminApi";
import {
  calculateAge,
  getTodayDate,
} from "../../../utils/ageCalculator";

import "./AddBiodata.css";

import PhotoCrop from "../../../components/PhotoCrop";

const API_URL = import.meta.env.VITE_API_URL;

function AddBiodata() {
  const [formData, setFormData] = useState({
    name: "",
    age: "",

    dateOfBirth: "",
    timeOfBirth: "",
    placeOfBirth: "",
    rashi: "",
    gan: "",

    diet: "Not Specified",
    income: "",
    gender: "",
    heightFeet: "",
    showWhatsapp: false,
    showViewPdf: false,
    showDownloadPdf: false,
    heightInches: "",
    contactNumber: "",
    maritalStatus: "Unmarried",
    manglikStatus: "Not Specified",
    caste: "",
    subCaste: "",
    mulban: "",
    ajavar: "",
    nanavar: "",
    fatherOccupation: "",
    motherOccupation: "",
    siblings: "",
    nativePlace: "",
    currentLocation: "",
    partnerPreference: "",
    city: "",
    state: "",
    education: "",
    occupation: "",
  });

  const [photo, setPhoto] = useState(null);
  const [pdf, setPdf] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => {
      const updated = {
        ...previous,
        [name]: value,
      };

      if (name === "dateOfBirth") {
        updated.age = value
          ? calculateAge(value)
          : "";
      }

      return updated;
    });
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files[0];

    if (!file) {
      setPhoto(null);
      return;
    }

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      event.target.value = "";
      setPhoto(null);
      return;
    }

    setPhoto(file);
  };

  const handlePdfChange = (event) => {
    const file = event.target.files[0];

    if (!file) {
      setPdf(null);
      return;
    }

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    if (!allowedTypes.includes(file.type)) {
      alert("Please select a PDF, JPG, JPEG, PNG, WebP, DOC or DOCX file.");
      event.target.value = "";
      setPdf(null);
      return;
    }

    setPdf(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!formData.name.trim()) {
      alert("Full Name is required.");
      return;
    }

    if (!/^\d{10}$/.test(formData.contactNumber)) {
      alert("Please enter a valid 10-digit WhatsApp number.");
      return;
    }

    const age = formData.dateOfBirth
      ? calculateAge(formData.dateOfBirth)
      : String(formData.age ?? "").trim() === ""
        ? ""
        : Number(formData.age);

    if (
      (formData.dateOfBirth || age !== "") &&
      (
        !Number.isInteger(age) ||
        age < 18 ||
        age > 100
      )
    ) {
      alert("Age must be between 18 and 100 years.");
      return;
    }


    if (!photo) {
      alert("Please upload one profile photo.");
      return;
    }

    if (!pdf) {
      alert("Please upload one biodata PDF.");
      return;
    }

    try {
      setUploading(true);

      const data = new FormData();

      // ==========================================
      // BIODATA INFORMATION
      // ==========================================

      data.append("name", formData.name);
      data.append("age", age);
      data.append("diet", formData.diet);
      data.append("income", formData.income);
      data.append("gender", formData.gender);

      const height =
        formData.heightFeet !== "" &&
        formData.heightInches !== ""
          ? `${formData.heightFeet} ft ${formData.heightInches} in`
          : "";

      data.append("height", height);

      data.append("contactNumber", formData.contactNumber);
      data.append("maritalStatus", formData.maritalStatus);
      data.append("manglikStatus", formData.manglikStatus);
      data.append("caste", formData.caste);
      data.append("subCaste", formData.subCaste);
      data.append("mulban", formData.mulban);
      data.append("ajavar", formData.ajavar);
      data.append("nanavar", formData.nanavar);
      data.append("dateOfBirth", formData.dateOfBirth);
      data.append("timeOfBirth", formData.timeOfBirth);
      data.append("placeOfBirth", formData.placeOfBirth);
      data.append("rashi", formData.rashi);
      data.append("gan", formData.gan);
      data.append("fatherOccupation", formData.fatherOccupation);
      data.append("motherOccupation", formData.motherOccupation);
      data.append("siblings", formData.siblings);
      data.append("nativePlace", formData.nativePlace);
      data.append("currentLocation", formData.currentLocation);

      data.append("partnerPreference", formData.partnerPreference);
      data.append("city", formData.city);
      data.append("state", formData.state);
      data.append("education", formData.education);
      data.append("occupation", formData.occupation);

      data.append("showWhatsapp",String(formData.showWhatsapp));

      data.append("showViewPdf",String(formData.showViewPdf));

      data.append("showDownloadPdf",String(formData.showDownloadPdf));


      // ==========================================
      // FILES
      // ==========================================

      data.append("photo", photo);
      data.append("biodataPdf", pdf);


      const response = await adminFetch(
        "/api/biodatas/upload",
        {
          method: "POST",
          body: data,
        }
      );


      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "Failed to upload biodata."
        );
      }

      alert(
        "Biodata uploaded successfully!"
      );

      // ==========================================
      // CLEAR FORM
      // ==========================================

      setFormData({
        name: "",
        age: "",

        dateOfBirth: "",
        timeOfBirth: "",
        placeOfBirth: "",
        rashi: "",
        gan: "",

        diet: "Not Specified",
        income: "",
        gender: "",
        heightFeet: "",
        heightInches: "",
        showWhatsapp: false,
        showViewPdf: false,
        showDownloadPdf: false,
        contactNumber: "",
        maritalStatus: "Unmarried",
        manglikStatus: "Not Specified",
        caste: "",
        subCaste: "",
        mulban: "",
        ajavar: "",
        nanavar: "",
        fatherOccupation: "",
        motherOccupation: "",
        siblings: "",
        nativePlace: "",
        currentLocation: "",
        partnerPreference: "",
        city: "",
        state: "",
        education: "",
        occupation: "",
      });

      setPhoto(null);
      setPdf(null);

      const photoInput =
        document.getElementById("photo");

      const pdfInput =
        document.getElementById("pdf");

      if (photoInput) {
        photoInput.value = "";
      }

      if (pdfInput) {
        pdfInput.value = "";
      }

    } catch (error) {
      console.error(
        "Upload error:",
        error
      );

      alert(
        error.message ||
          "Something went wrong while uploading biodata."
      );

    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="add-biodata-page">

      {/* ========================================
          HEADER
      ======================================== */}

      <div className="add-biodata-header">

        <h1>
          Add Biodata
        </h1>

        <p>
          Jaiswal Vaivaahiki Admin Panel
        </p>

      </div>


      <form
        className="biodata-form"
        onSubmit={handleSubmit}
      >

        {/* ========================================
            PERSONAL INFORMATION
        ======================================== */}

        <div className="form-section">

          <h2>
            Personal Information
          </h2>

          <div className="form-grid">

            <div className="form-group">

              <label htmlFor="name">
                Full Name
              </label>

              <input
                id="name"
                name="name"
                type="text"
                placeholder="Enter full name"
                value={formData.name}
                onChange={handleChange}
                required
              />

            </div>


            <div className="form-group">

              <label htmlFor="gender">
                Gender
              </label>

              <select
                id="gender"
                name="gender"
                value={formData.gender}
                onChange={handleChange}

              >

                <option value="">
                  Select gender
                </option>

                <option value="Male">
                  Male
                </option>

                <option value="Female">
                  Female
                </option>

              </select>

            </div>


            <div className="form-group">
              <label htmlFor="age">
                Age
              </label>

              <input
                id="age"
                name="age"
                type="number"
                min="18"
                max="100"
                placeholder="Enter age"
                value={formData.age}
                onChange={handleChange}
                readOnly={Boolean(formData.dateOfBirth)}

              />
            </div>


            <div className="form-group">
              <label htmlFor="dateOfBirth">
                Date of Birth (Optional)
              </label>

              <input
                id="dateOfBirth"
                name="dateOfBirth"
                type="date"
                max={getTodayDate()}
                value={formData.dateOfBirth}
                onChange={handleChange}
              />
            </div>


            <div className="form-group">
              <label htmlFor="timeOfBirth">
                Time of Birth (Optional)
              </label>

              <input
                id="timeOfBirth"
                name="timeOfBirth"
                type="time"
                value={formData.timeOfBirth}
                onChange={handleChange}
              />
            </div>


            <div className="form-group">
              <label htmlFor="placeOfBirth">
                Place of Birth (Optional)
              </label>

              <input
                id="placeOfBirth"
                name="placeOfBirth"
                type="text"
                placeholder="Not specified"
                value={formData.placeOfBirth}
                onChange={handleChange}
                maxLength={250}
              />
            </div>


            <div className="form-group">
              <label htmlFor="rashi">
                Rashi (Optional)
              </label>

              <input
                id="rashi"
                name="rashi"
                type="text"
                placeholder="Not specified"
                value={formData.rashi}
                onChange={handleChange}
                maxLength={250}
              />
            </div>


            <div className="form-group">
              <label htmlFor="gan">
                Gan (Optional)
              </label>

              <input
                id="gan"
                name="gan"
                type="text"
                placeholder="Not specified"
                value={formData.gan}
                onChange={handleChange}
                maxLength={250}
              />
            </div>


            <div className="form-group">

              <label htmlFor="heightFeet">
                Height (Feet & Inches)
              </label>

              <div
                style={{
                  display: "flex",
                  gap: "12px",
                }}
              >

                {/* FEET */}

                <select
                  id="heightFeet"
                  name="heightFeet"
                  value={formData.heightFeet}
                  onChange={handleChange}
                >
                  <option value="">
                    Select Feet
                  </option>

                  {Array.from(
                    { length: 6 },
                    (_, index) => index + 3
                  ).map((feet) => (
                    <option
                      key={feet}
                      value={feet}
                    >
                      {feet} ft
                    </option>
                  ))}

                </select>

                {/* INCHES */}

                <select
                  id="heightInches"
                  name="heightInches"
                  value={formData.heightInches}
                  onChange={handleChange}
                >
                  <option value="">
                    Select Inches
                  </option>

                  {Array.from(
                    { length: 12 },
                    (_, index) => index
                  ).map((inches) => (
                    <option
                      key={inches}
                      value={inches}
                    >
                      {inches} in
                    </option>
                  ))}

                </select>

              </div>

            </div>


            <div className="form-group">

              <label>Diet</label>

              <select
                name="diet"
                value={formData.diet}
                onChange={handleChange}
              >

                <option value="">
                  Select Diet
                </option>

                <option value="Vegetarian">
                  Vegetarian
                </option>

                <option value="Non-Vegetarian">
                  Non-Vegetarian
                </option>

                <option value="Not Specified">
                  Not Specified
                </option>

              </select>

            </div>


            <div className="form-group">

              <label htmlFor="maritalStatus">
                Marital Status
              </label>

              <select
                id="maritalStatus"
                name="maritalStatus"
                value={formData.maritalStatus}
                onChange={handleChange}
              >

                <option value="">
                  Select marital status
                </option>

                <option value="Unmarried">
                  Unmarried
                </option>

                <option value="Remarriage">Remarriage</option>

                <option value="Divorced">
                  Divorced
                </option>

                <option value="Widowed">
                  Widowed
                </option>

                <option value="Not Specified">
                  Not Specified
                </option>

              </select>

            </div>


            <div className="form-group">

              <label htmlFor="manglikStatus">
                Manglik Status
              </label>

              <select
                id="manglikStatus"
                name="manglikStatus"
                value={formData.manglikStatus}
                onChange={handleChange}

              >

                <option value="">
                  Select Manglik Status
                </option>

                <option value="Yes">
                  Yes
                </option>

                <option value="No">
                  No
                </option>

                <option value="Aanshik">
                  Aanshik
                </option>

                <option value="Not Specified">
                  Not Specified
                </option>

              </select>

            </div>


            <div className="form-group">

              <label htmlFor="caste">
                Caste
              </label>

              <input
                type="text"
                id="caste"
                name="caste"
                list="casteOptions"
                value={formData.caste}
                onChange={handleChange}
                placeholder="Select or enter caste"
                maxLength={100}
              />

              <datalist id="casteOptions">
                <option value="Kalar" />
                <option value="Kalwar" />
                <option value="Kalal" />
              </datalist>

            </div>


            <div className="form-group">

              <label htmlFor="subCaste">
                Sub-caste
              </label>

              <input
                id="subCaste"
                name="subCaste"
                type="text"
                placeholder="Enter sub-caste"
                value={formData.subCaste}
                onChange={handleChange}
              />

            </div>


            <div className="form-group">

              <label htmlFor="mulban">
                Mulban (Optional)
              </label>

              <input
                type="text"
                id="mulban"
                name="mulban"
                value={formData.mulban}
                onChange={handleChange}
                placeholder="Enter Mulban"
                maxLength={100}
              />

            </div>


            <div className="form-group">
              <label htmlFor="ajavar">
                Ajavar (Optional)
              </label>

              <input
                type="text"
                id="ajavar"
                name="ajavar"
                value={formData.ajavar}
                onChange={handleChange}
                placeholder="Enter Ajavar"
                maxLength={100}
              />
            </div>

            <div className="form-group">
              <label htmlFor="nanavar">
                Nanavar (Optional)
              </label>

              <input
                type="text"
                id="nanavar"
                name="nanavar"
                value={formData.nanavar}
                onChange={handleChange}
                placeholder="Enter Nanavar"
                maxLength={100}
              />
            </div>


            <div className="form-group">

              <label htmlFor="city">
                City
              </label>

              <input
                id="city"
                name="city"
                type="text"
                placeholder="e.g. Patna"
                value={formData.city}
                onChange={handleChange}

              />

            </div>


            <div className="form-group">

              <label htmlFor="state">
                State
              </label>

              <input
                id="state"
                name="state"
                type="text"
                placeholder="e.g. Bihar"
                value={formData.state}
                onChange={handleChange}

              />

            </div>


            <div className="form-group">

              <label htmlFor="education">
                Education
              </label>

              <input
                id="education"
                name="education"
                type="text"
                placeholder="e.g. M.Tech"
                value={formData.education}
                onChange={handleChange}

              />

            </div>


            <div className="form-group">

              <label htmlFor="occupation">
                Occupation (Optional)
              </label>

              <input
                id="occupation"
                name="occupation"
                type="text"
                placeholder="e.g. Software Engineer"
                value={formData.occupation}
                onChange={handleChange}
              />

            </div>


            <div className="form-group">

              <label htmlFor="income">
                Annual Income (₹ Lakh)
              </label>

              <input
                id="income"
                name="income"
                type="number"
                min="0"
                max="1000"
                step="0.1"
                placeholder="e.g. 10"
                value={formData.income}
                onChange={handleChange}
              />

            </div>


            <div className="form-group">

              <label htmlFor="contactNumber">
                WhatsApp Number
              </label>

              <input
                id="contactNumber"
                name="contactNumber"
                type="tel"
                placeholder="Enter 10-digit WhatsApp number"
                value={formData.contactNumber}
                onChange={handleChange}
                maxLength="10"
                pattern="[0-9]{10}"
                inputMode="numeric"
                required
              />

            </div>


            <div className="form-group">
              <label htmlFor="fatherOccupation">
                Father's Occupation (Optional)
              </label>

              <input
                type="text"
                id="fatherOccupation"
                name="fatherOccupation"
                value={formData.fatherOccupation}
                onChange={handleChange}
                placeholder="Enter father's occupation"
                maxLength={250}
              />
            </div>

            <div className="form-group">

              <label htmlFor="motherOccupation">
                Mother's Occupation (Optional)
              </label>

              <input
                type="text"
                id="motherOccupation"
                name="motherOccupation"
                value={formData.motherOccupation}
                onChange={handleChange}
                placeholder="Enter Mother's Occupation"
                maxLength={250}
              />

            </div>

            <div className="form-group">

              <label htmlFor="siblings">
                Siblings (Optional)
              </label>

              <textarea
                id="siblings"
                name="siblings"
                value={formData.siblings}
                onChange={handleChange}
                placeholder="e.g. 1 elder brother, 1 younger sister"
                rows={3}
                maxLength={500}
              />

            </div>

            <div className="form-group">
              <label htmlFor="nativePlace">
                Native Place (Optional)
              </label>

              <input
                type="text"
                id="nativePlace"
                name="nativePlace"
                value={formData.nativePlace}
                onChange={handleChange}
                placeholder="Enter native place"
                maxLength={250}
              />
            </div>

            <div className="form-group">
              <label htmlFor="currentLocation">
                Current Location (Optional)
              </label>

              <input
                type="text"
                id="currentLocation"
                name="currentLocation"
                value={formData.currentLocation}
                onChange={handleChange}
                placeholder="Enter current city and state"
                maxLength={250}
              />
            </div>


            <div className="form-group">
              <label htmlFor="partnerPreference">
                Partner's Preference
              </label>

              <textarea
                id="partnerPreference"
                name="partnerPreference"
                value={formData.partnerPreference}
                onChange={handleChange}
                placeholder="Enter partner's preference"
                rows={3}
                maxLength={500}
              />
            </div>

            {/* ==================================================
                PER-PROFILE BUTTON VISIBILITY
            ================================================== */}

            <div className="form-group">
              <label htmlFor="showWhatsapp">
                Contact on WhatsApp
              </label>

              <select
                id="showWhatsapp"
                name="showWhatsapp"
                value={String(formData.showWhatsapp)}
                onChange={(event) =>
                  setFormData((previous) => ({
                    ...previous,
                    showWhatsapp: event.target.value === "true",
                  }))
                }
              >
                <option value="true">Show Button</option>
                <option value="false">Hide Button</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="showViewPdf">
                View Biodata PDF
              </label>

              <select
                id="showViewPdf"
                name="showViewPdf"
                value={String(formData.showViewPdf)}
                onChange={(event) =>
                  setFormData((previous) => ({
                    ...previous,
                    showViewPdf: event.target.value === "true",
                  }))
                }
              >
                <option value="true">Show Button</option>
                <option value="false">Hide Button</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="showDownloadPdf">
                Download Biodata PDF
              </label>

              <select
                id="showDownloadPdf"
                name="showDownloadPdf"
                value={String(formData.showDownloadPdf)}
                onChange={(event) =>
                  setFormData((previous) => ({
                    ...previous,
                    showDownloadPdf: event.target.value === "true",
                  }))
                }
              >
                <option value="true">Show Button</option>
                <option value="false">Hide Button</option>
              </select>
            </div>


          </div>

        </div>


        {/* ========================================
            PROFILE PHOTO
        ======================================== */}

        <div className="form-section">

          <h2>
            Profile Photo
          </h2>

          <p className="form-help">
            Upload exactly one photo for this person.
          </p>

          <div className="file-upload">

            <label htmlFor="photo">
              Choose Profile Photo
            </label>

            <PhotoCrop
              id="photo"
              file={photo}
              onChange={setPhoto}
            />

            {photo && (
              <div className="selected-file">
                Selected: {photo.name}
              </div>
            )}

          </div>

        </div>


        {/* ========================================
            BIODATA PDF
        ======================================== */}

        <div className="form-section">

          <h2>
            Biodata PDF
          </h2>

          <p className="form-help">
            Upload exactly one PDF containing the
            complete biodata.
          </p>

          <div className="file-upload">

            <label htmlFor="pdf">
              Choose Biodata PDF
            </label>

            <input
              id="pdf"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
              onChange={handlePdfChange}
              required
            />

            {pdf && (
              <div className="selected-file">
                Selected: {pdf.name}
              </div>
            )}

          </div>

        </div>


        {/* ========================================
            SUBMIT
        ======================================== */}

        <div className="form-submit">

          <button
            type="submit"
            className="upload-biodata-btn"
            disabled={uploading}
          >

            {uploading
              ? "Uploading..."
              : "Upload Biodata"}

          </button>

        </div>

      </form>

    </div>
  );
}

export default AddBiodata;
