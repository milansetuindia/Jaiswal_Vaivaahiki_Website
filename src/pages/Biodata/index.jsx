// src/pages/Biodata/index.jsx

import { useEffect, useState, useRef } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { FaWhatsapp, FaShareAlt } from "react-icons/fa";
import "./Biodata.css";

import {
  calculateAge,
} from "../../utils/ageCalculator";

import { toPng } from "html-to-image";



const API_URL = import.meta.env.VITE_API_URL;


// ======================================================
// GET FILE URL
// ======================================================

const getFileUrl = (filePath) => {

  if (!filePath) {
    return "";
  }

  if (
    filePath.startsWith("http://") ||
    filePath.startsWith("https://")
  ) {
    return filePath;
  }

  return `${API_URL}${filePath}`;

};


// ======================================================
// BIODATA COMPONENT
// ======================================================

function Biodata() {

  const { id } = useParams();

  const location = useLocation();

  const navigate = useNavigate();

  const isAdminView =
    location.state?.fromAdmin === true;


  const [biodata, setBiodata] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [viewingPdf, setViewingPdf] =
    useState(false);

  const [downloadingPdf, setDownloadingPdf] =
    useState(false);

  const shareCardRef = useRef(null);

  const [sharingProfile, setSharingProfile] =
    useState(false);

  const profileUrl =
    `https://jaiswal-vaivaahiki.com${location.pathname}`;

  const shareText =
    `If interested, click here:\n` +
    `${profileUrl}`;




  // ======================================================
  // FETCH BIODATA
  // ======================================================

  useEffect(() => {

    const fetchBiodata = async () => {

      try {

        setLoading(true);

        setBiodata(null);

        setError("");


        const endpoint = isAdminView
          ? `${API_URL}/api/biodatas/admin/${id}`
          : `${API_URL}/api/biodatas/${id}`;

        const response = await fetch(endpoint, {
          credentials: isAdminView
            ? "include"
            : "omit",
          cache: "no-store",
        });


        const result =
          await response.json();


        if (!response.ok) {

          throw new Error(
            result.message ||
            "Failed to fetch biodata."
          );

        }




        setBiodata(
          result.biodata
        );

      } catch (err) {

        console.error(
          "Fetch biodata error:",
          err
        );


        setError(
          err.message ||
          "Unable to load biodata."
        );

      } finally {

        setLoading(false);

      }

    };


    if (id) {

      fetchBiodata();

    }

  }, [id, isAdminView]);


  // ======================================================
// BACK TO PREVIOUS PAGE
// ======================================================

const handleBack = () => {
  if (isAdminView) {
    navigate(-1);
    return;
  }

  // ====================================================
  // RETURN TO SEARCH PAGE
  // ====================================================

  if (location.state?.fromSearch) {

    navigate(
      "/search",
      {
        replace: true,

        state: {
          restoreSearch: true,

          page:
            location.state.page || 1,

          scrollPosition:
            location.state.scrollPosition,

          selectedProfileId:
            location.state.selectedProfileId,
        },
      }
    );

    return;

  }


  // ====================================================
  // RETURN TO HOME PAGE
  // ====================================================

  if (location.state?.fromHome) {

    navigate(
      "/",
      {
        replace: true,

        state: {
          restoreHome: true,

          page:
            location.state.page || 1,

          scrollPosition:
            location.state.scrollPosition,

          selectedProfileId:
            location.state.selectedProfileId,
        },
      }
    );

    return;

  }


  // ====================================================
  // FALLBACK
  // ====================================================

  navigate("/");

};



  // ======================================================
  // WHATSAPP CONTACT - DIRECT BUSINESS LINK
  // ======================================================

  const cleanContactNumber = String(
    biodata?.contactNumber || ""
  ).replace(/\D/g, "");


  const whatsappMessage =
    `🙏 Namaste,

This message is regarding your biodata profile listed on the jaiswal-vaivaahiki.com
Profile number- ${biodata?.profileNumber || "Not assigned"}`;


  // ======================================================
  // WHATSAPP BUSINESS URL
  // ======================================================

  const biodataWhatsappBusinessUrl =
    `whatsapp://send?phone=91${cleanContactNumber}&text=${encodeURIComponent(
      whatsappMessage
    )}`;

  // ======================================================
  // OPEN WHATSAPP DIRECTLY
  // ======================================================

  const openWhatsappBusiness = () => {
    window.location.href = biodataWhatsappBusinessUrl;
  };

  // ======================================================
  // CONTACT ADMIN FOR ANY QUERY
  // ======================================================

  const adminWhatsappNumber = "919973488893";



  const adminWhatsappMessage =
    `🙏 Namaste.

Profile number- ${biodata?.profileNumber || "Not assigned"}

I am interested in this profile and am sharing my biodata for further consideration.`;



  const adminWhatsappUrl =
    `whatsapp://send?phone=${adminWhatsappNumber}&text=${encodeURIComponent(
      adminWhatsappMessage
    )}`;

  const contactAdmin = () => {
    window.location.href = adminWhatsappUrl;
  };


  // ======================================================
    // SHARE BIODATA PROFILE
    // ======================================================

    const handleShareProfile = async () => {

      if (!biodata || !shareCardRef.current) {
        return;
      }

      try {

        setSharingProfile(true);

        // Copy the profile message and link
        let linkCopied = false;

        try {
          await navigator.clipboard.writeText(shareText);
          linkCopied = true;
        } catch (error) {
          console.warn("Clipboard unavailable:", error);
        }

        // Generate profile image
        const dataUrl = await toPng(
          shareCardRef.current,
          {
            pixelRatio: 2,
            backgroundColor: "#ffffff",
            cacheBust: true,
          }
        );

        const response = await fetch(dataUrl);
        const blob = await response.blob();

        const file = new File(
          [blob],
          `${biodata.profileNumber || "Biodata"}.png`,
          {
            type: "image/png",
          }
        );

        // Native mobile sharing
        const shareData = {
          files: [file],
          text: shareText,
        };

        if (
          navigator.share &&
          navigator.canShare?.(shareData)
        ) {

          try {
            await navigator.share(shareData);
            return;
          } catch (error) {
            if (error.name === "AbortError") {
              return;
            }

            console.warn("Native sharing failed:", error);
          }

        }

        // Download image fallback
        const link = document.createElement("a");

        link.href = dataUrl;
        link.download = file.name;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        alert(
          linkCopied
            ? "Profile image downloaded. Profile link copied. Paste the message into WhatsApp and attach the image."
            : `Profile image downloaded. Share this profile link:\n${profileUrl}`
        );

      } catch (error) {

        console.error(
          "Profile sharing error:",
          error
        );

        alert(
          "Unable to share the profile. Please try again."
        );

      } finally {

        setSharingProfile(false);

      }

    };







  // ======================================================
  // VIEW BIODATA PDF
  // ======================================================

  const handleViewPdf = async () => {

    if (!biodata?.biodataPdf) {
      return;
    }


    /*
     * Open the new tab immediately.
     *
     * This is important for mobile/tablet browsers
     * because opening the tab after an async fetch
     * can sometimes be treated as a blocked popup.
     */

    const newTab =
      window.open(
        "",
        "_blank"
      );


    if (!newTab) {

      alert(
        "Please allow pop-ups for this website to view the Document."
      );

      return;

    }


    try {

      setViewingPdf(true);


      /*
       * Show a temporary message while
       * the PDF is being loaded.
       */

      newTab.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Loading Biodata...</title>

            <style>
              body {
                margin: 0;
                min-height: 100vh;
                display: flex;
                align-items: center;
                justify-content: center;
                font-family: Arial, sans-serif;
                background: #f7f7fb;
                color: #7d0000;
              }

              .message {
                text-align: center;
                padding: 30px;
              }

              h2 {
                margin-bottom: 10px;
              }

              p {
                color: #666;
              }
            </style>
          </head>

          <body>
            <div class="message">
              <h2>Loading Biodata...</h2>
              <p>Please wait.</p>
            </div>
          </body>
        </html>
      `);

      newTab.document.close();


      // ==================================================
      // FETCH PDF
      // ==================================================

      const pdfUrl =
        getFileUrl(
          biodata.biodataPdf
        );


      const response =
        await fetch(pdfUrl);


      if (!response.ok) {

        throw new Error(
          "Failed to load"
        );

      }


      // ==================================================
      // CONVERT RESPONSE TO BLOB
      // ==================================================

      const blob =
        await response.blob();


      /*
       * Make sure the browser receives
       * the correct PDF MIME type.
       */

      const pdfBlob = new Blob([blob], {
        type:
          biodata.biodataFileMimeType ||
          "application/pdf",
      });


      // ==================================================
      // CREATE TEMPORARY PDF URL
      // ==================================================

      const blobUrl =
        window.URL.createObjectURL(
          pdfBlob
        );


      /*
       * Navigate the already-opened tab
       * to the Blob PDF URL.
       */

      newTab.location.href =
        blobUrl;


      /*
       * Do NOT revoke the Blob URL immediately.
       *
       * The PDF viewer needs time to load it.
       */

      setTimeout(() => {

        window.URL.revokeObjectURL(
          blobUrl
        );

      }, 60000);


    } catch (error) {

      console.error(
        "Document view error:",
        error
      );


      /*
       * Close the empty/loading tab
       * if something went wrong.
       */

      try {

        newTab.close();

      } catch {
        // Ignore close errors
      }


      alert(
        "Unable to open the biodata. Please try again."
      );

    } finally {

      setViewingPdf(false);

    }

  };


  // ======================================================
  // DOWNLOAD BIODATA PDF
  // ======================================================

  const handleDownloadPdf = async () => {

    if (!biodata?.biodataPdf) {
      return;
    }


    try {

      setDownloadingPdf(true);


      const pdfUrl =
        getFileUrl(
          biodata.biodataPdf
        );


      const response =
        await fetch(pdfUrl);


      if (!response.ok) {

        throw new Error(
          "Failed to download"
        );

      }


      const blob =
        await response.blob();


      /*
       * Make sure the Blob is treated as a PDF.
       */

      const pdfBlob = new Blob([blob], {
        type:
          biodata.biodataFileMimeType ||
          "application/pdf",
      });


      const blobUrl =
        window.URL.createObjectURL(
          pdfBlob
        );


      const link =
        document.createElement(
          "a"
        );


      link.href =
        blobUrl;


      link.download =
        `${biodata.name || "Biodata"}-Biodata.${biodata.biodataFileExtension || "pdf"}`;


      document.body.appendChild(
        link
      );


      link.click();


      document.body.removeChild(
        link
      );


      /*
       * Give the browser a moment
       * before releasing the object URL.
       */

      setTimeout(() => {

        window.URL.revokeObjectURL(
          blobUrl
        );

      }, 1000);


    } catch (error) {

      console.error(
        "Document download error:",
        error
      );


      alert(
        "Unable to download the biodata. Please try again."
      );

    } finally {

      setDownloadingPdf(false);

    }

  };


  // ======================================================
  // LOADING
  // ======================================================

  if (loading) {

    return (

      <div className="biodata-page">

        <div className="biodata-message">

          <h2>
            Loading Biodata...
          </h2>

          <p>
            Please wait while we load the profile.
          </p>

        </div>

      </div>

    );

  }


  // ======================================================
  // ERROR
  // ======================================================

  if (error) {

    return (

      <div className="biodata-page">

        <div className="biodata-message error">

          <h2>
            Unable to load biodata
          </h2>

          <p>
            {error}
          </p>

          <button
            type="button"
            onClick={handleBack}
          >
            ← Go Back
          </button>

        </div>

      </div>

    );

  }


  // ======================================================
  // BIODATA NOT FOUND
  // ======================================================

  if (!biodata) {

    return (

      <div className="biodata-page">

        <div className="biodata-message">

          <h2>
            Biodata Not Found
          </h2>

          <p>
            This profile may have been removed
            or does not exist.
          </p>

          <button
            type="button"
            onClick={handleBack}
          >
            ← Go Back
          </button>

        </div>

      </div>

    );

  }

  const canShowWhatsapp =
    Boolean(biodata.contactNumber) &&
    (
      isAdminView ||
      biodata.showWhatsapp !== false
    );

  const canViewBiodata =
    Boolean(biodata.biodataPdf) &&
    (
      isAdminView ||
      biodata.showViewPdf !== false
    ) &&
    [
      "pdf",
      "jpg",
      "jpeg",
      "png",
      "webp",
    ].includes(
      biodata.biodataFileExtension || "pdf"
    );

  const canDownloadBiodata =
    Boolean(biodata.biodataPdf) &&
    (
      isAdminView ||
      biodata.showDownloadPdf !== false
    );

  const formatDateOfBirth = (date) => {
    if (
      typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
      return "Not specified";
    }

    const [year, month, day] = date.split("-");

    return `${day}-${month}-${year}`;
  };

  const formatTimeOfBirth = (time) => {
    if (
      typeof time !== "string" ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
    ) {
      return "Not specified";
    }

    const [hours, minutes] = time.split(":");

    const hour = Number(hours);

    const period = hour >= 12 ? "PM" : "AM";

    const formattedHour = hour % 12 || 12;

    return `${formattedHour}:${minutes} ${period}`;
  };






  const displayValue = (value) => {
    if (value === null || value === undefined) {
      return "";
    }

    const text = String(value).trim();

    if (text.toLowerCase() === "not specified") {
      return "";
    }

    return text;
  };


  const calculatedAge = calculateAge(
    biodata.dateOfBirth
  );

  const currentAge =
    calculatedAge !== ""
      ? calculatedAge
      : biodata.age;



  const profileDetails = [
    {
      label: "Profile Number",
      value: biodata.profileNumber || "Not assigned",
    },

    {
      label: "Gender",
      value: biodata.gender || "Not specified",
    },

    {
      label: "Age",
      value: currentAge
        ? `${currentAge} Years`
        : "",
    },

    {
      label: "Date of Birth",
      value: formatDateOfBirth(biodata.dateOfBirth),
    },

    {
      label: "Time of Birth",
      value: formatTimeOfBirth(biodata.timeOfBirth),
    },

    {
      label: "Place of Birth",
      value: biodata.placeOfBirth?.trim() || "Not specified",
    },

    {
      label: "Rashi",
      value: biodata.rashi?.trim() || "Not specified",
    },

    {
      label: "Gan",
      value: biodata.gan?.trim() || "Not specified",
    },

    ...(
      biodata.rashiGan?.trim() &&
      (!biodata.rashi?.trim() || !biodata.gan?.trim())
        ? [
            {
              label: "Rashi & Gan",
              value: biodata.rashiGan.trim(),
            },
          ]
        : []
    ),

    {
      label: "Height",
      value: biodata.height || "Not specified",
    },

    {
      label: "Diet",
      value: biodata.diet || "Not specified",
    },

    {
      label: "Caste",
      value: biodata.caste || "Not specified",
    },

    {
      label: "Subcaste",
      value: biodata.subCaste || "Not specified",
    },

    {
      label: "Mulban",
      value: biodata.mulban?.trim(),
      hideIfEmpty: true,
    },

    {
      label: "Marital Status",
      value: biodata.maritalStatus || "Not specified",
    },

    {
      label: "Manglik Status",
      value: biodata.manglikStatus || "Not specified",
    },

    {
      label: "Qualification",
      value: biodata.education || "Not specified",
    },

    {
      label: "Profession",
      value: biodata.occupation || "Not specified",
    },

    {
      label: "Annual Income",
      value:
        biodata.income !== null &&
        biodata.income !== undefined &&
        biodata.income !== ""
          ? `₹${biodata.income} Lakh`
          : "Not specified",
    },

    {
      label: "City",
      value: biodata.city || "Not specified",
    },

    {
      label: "State",
      value: biodata.state || "Not specified",
    },

    {
      label: "About Family",
      value: biodata.aboutFamily?.trim() || "Not specified",
    },

    {
      label: "Partner's Preferences",
      value: biodata.partnerPreference || "Not specified",
    },
  ]
    .map((detail) => ({
      ...detail,
      value: displayValue(detail.value),
    }))
    .filter(
      (detail) => !detail.hideIfEmpty || detail.value
    );







  // ======================================================
  // PROFILE
  // ======================================================

  return (

    <div className="biodata-page">
      {/* ==================================================
          SHAREABLE BIODATA CARD
      ================================================== */}

      <div className="share-card-wrapper" aria-hidden="true">

        <div
          ref={shareCardRef}
          className="share-profile-card"
        >

          <div className="share-card-brand">
            🎊 जायसवाल वैवाहिकी 🎊

            <div className="share-card-admin">
              एडमिन - 9006129555
            </div>
          </div>

          {biodata.photo && (
            <img
              src={getFileUrl(biodata.photo)}
              alt="Profile"
              className="share-profile-photo"
              crossOrigin="anonymous"
            />
          )}

          <h1 className="share-profile-name">
            {biodata.name}
          </h1>

          <div className="share-profile-details">

            {profileDetails.map(({ label, value }) => (

              <p key={label}>

                <strong>{label}:</strong>{" "}
                {value}

              </p>

            ))}

          </div>

        <div className="share-card-footer">
          www.jaiswal-vaivaahiki.com
        </div>

      </div>

    </div>



      {/* ==================================================
          PROFILE HEADER
      ================================================== */}


      <div className="profile-header">

        {/* BACK BUTTON - MOBILE AND TABLET ONLY */}

        <button
          type="button"
          onClick={handleBack}
          className="biodata-back-btn biodata-mobile-back"
        >
          ← Back
        </button>

        <div className="profile-photo-container">


          {biodata.photo ? (

            <img
              src={getFileUrl(
                biodata.photo
              )}
              alt={biodata.name}
            />

          ) : (

            <div className="no-profile-photo">
              No Photo
            </div>

          )}

        </div>


        <div className="profile-info">

        <button
          type="button"
          onClick={handleBack}
          className="biodata-back-btn biodata-top-back"
        >
          ← Back
        </button>

        <h1>
          {biodata.name}
        </h1>

        {profileDetails.map(({ label, value }) => (

          <p key={label}>

            <strong>{label}:</strong>{" "}
            {value}

          </p>


        ))}
        {isAdminView && biodata.contactNumber && (
          <p>
            <strong>Contact Number:</strong>{" "}
            {biodata.contactNumber}
          </p>
        )}

        </div>

      </div>


      <div className="profile-share-section">

        <button
          type="button"
          className="profile-share-btn"
          onClick={handleShareProfile}
          disabled={sharingProfile}
        >

          <FaShareAlt />

          <span>
            {sharingProfile
              ? "Preparing Profile..."
              : "Share Profile"}
          </span>

        </button>

      </div>


      {/* ==================================================
          CONTACT / WHATSAPP
      ================================================== */}


      {canShowWhatsapp && (

        <div className="biodata-contact-section">

          <button
            type="button"
            className="biodata-whatsapp-btn"
            onClick={openWhatsappBusiness}
            aria-label="Contact this profile on WhatsApp"
          >

            <span className="biodata-whatsapp-icon">
              <FaWhatsapp />
            </span>

            <span>
              Contact on WhatsApp
            </span>

          </button>

        </div>
      )}


      {/* ==================================================
            CONTACT ADMIN BUTTON
      ================================================== */}

      <div className="biodata-contact-section send-biodata-section">

        <p className="suitable-match-text">
          If interested and have a suitable match
        </p>

        <button
          type="button"
          className="biodata-whatsapp-btn contact-admin-btn"
          onClick={contactAdmin}
          aria-label="Send your biodata to admin"
        >
          <span className="biodata-whatsapp-icon">
              <FaWhatsapp />
          </span>

          <span>
              Send Your Biodata
          </span>
        </button>

      </div>








        {/* ==================================================
            BIODATA PDF - ADMIN VISIBILITY SETTINGS
        ================================================== */}

        {(canViewBiodata || canDownloadBiodata) && (

            <div className="section">

              <h2>
                Biodata Document
              </h2>

              <p>
                View or download the complete biodata document.
              </p>

              <div className="pdf-buttons">

                {/* VIEW PDF BUTTON */}

                {canViewBiodata && (

                  <button
                    type="button"
                    onClick={handleViewPdf}
                    className="pdf-btn view-pdf-btn"
                    disabled={viewingPdf}
                  >
                    {viewingPdf
                      ? "Opening Biodata..."
                      : "View Biodata"}
                  </button>

                )}

                {/* DOWNLOAD PDF BUTTON */}

                {canDownloadBiodata && (

                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="pdf-btn download-pdf-btn"
                    disabled={downloadingPdf}
                  >
                    {downloadingPdf
                      ? "Downloading..."
                      : "Download Biodata"}
                  </button>

                )}

              </div>

            </div>

        )}




      {/* ==================================================
          BACK BUTTON
      ================================================== */}

      <div className="biodata-back">
        <button
          type="button"
          onClick={handleBack}
          className="biodata-back-btn"
        >
          ← Back
        </button>
      </div>

    </div>
  );
}

export default Biodata;
