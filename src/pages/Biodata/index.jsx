// src/pages/Biodata/index.jsx

import { useEffect, useState, useRef } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  FaWhatsapp,
  FaFilePdf,
  FaImage,
  FaLink,
} from "react-icons/fa";
import "./Biodata.css";

import {
  calculateAge,
} from "../../utils/ageCalculator";

import matrimonialBorder from "../../assets/matrimonial-border.png?inline";

import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";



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
    useState(null);

  const [readyShare, setReadyShare] =
    useState(null);

  useEffect(() => {
    setReadyShare(null);
  }, [id, isAdminView]);

  const profileUrl = `https://jaiswal-vaivaahiki.com/p/${encodeURIComponent(
    biodata?.profileNumber || biodata?._id || id
  )}`;

  const shareMessage =
    "Click here to view the profile and send your biodata:";

  const shareText =
    `${shareMessage}\n${profileUrl}`;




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

  const adminWhatsappNumber = "919973167385";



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
    // SHARE PROFILE AS PDF OR IMAGE
    // ======================================================

    const handleShareProfile = async (format) => {

      if (!biodata || !shareCardRef.current) {
        return;
      }

      try {

        setSharingProfile(format);

        // Check if a file of this format
        // has already been prepared.

        const isRetry =
          readyShare?.id === id &&
          readyShare?.format === format &&
          Boolean(readyShare.file);

        let file = isRetry
          ? readyShare.file
          : null;

        let linkCopied = isRetry
          ? readyShare.linkCopied
          : false;

        // ==================================================
        // GENERATE FILE
        // ==================================================

        if (!file) {

          setReadyShare(null);

          const card = shareCardRef.current;

          // Name + Qualification

          const profileName = [
            biodata.name?.trim() || "Biodata",
            biodata.education?.trim(),
          ]
            .filter(
              (value) =>
                value &&
                value.toLowerCase() !== "not specified"
            )
            .join(" - ")
            .replace(/[<>:"/\\|?*]/g, "-");

          // Copy accompanying profile link

          try {

            await navigator.clipboard.writeText(
              shareText
            );

            linkCopied = true;

          } catch (error) {

            console.warn(
              "Clipboard unavailable:",
              error
            );

          }

          // Wait for fonts

          if (document.fonts) {
            await document.fonts.ready;
          }

          // Wait for profile photo and border

          await Promise.all(
            Array.from(
              card.querySelectorAll("img")
            ).map((img) => img.decode())
          );

          const cardRect =
            card.getBoundingClientRect();

          // Collect clickable links

          const clickableLinks = Array.from(
            card.querySelectorAll(
              ".share-profile-link, .share-website-link"
            )
          ).map((element) => ({
            rect: element.getBoundingClientRect(),
            url: element.href,
          }));

          // Generate decorated biodata image

          const profileLink =
            card.querySelector(".share-profile-link");

          // Store original display style

          const originalDisplay =
            profileLink?.style.display;

          // Hide profile link only for IMAGE sharing

          if (format === "image" && profileLink) {

            profileLink.style.display = "none";

          }

          let dataUrl;

          try {

            dataUrl = await toPng(card, {
              pixelRatio: 2,
              backgroundColor: "#fffaf0",
              cacheBust: true,
            });

          } finally {

            // Restore profile link after image generation

            if (format === "image" && profileLink) {

              profileLink.style.display = originalDisplay;

            }

          }

          // ==================================================
          // PDF FORMAT
          // ==================================================

          if (format === "pdf") {

            const pdfWidth = 210;

            const pdfHeight =
              (cardRect.height / cardRect.width) *
              pdfWidth;

            const pdf = new jsPDF({

              orientation:
                pdfHeight >= pdfWidth
                  ? "portrait"
                  : "landscape",

              unit: "mm",

              format: [
                pdfWidth,
                pdfHeight,
              ],

              compress: true,

            });

            pdf.addImage(
              dataUrl,
              "PNG",
              0,
              0,
              pdfWidth,
              pdfHeight
            );

            // Add clickable PDF links

            const scale =
              pdfWidth / cardRect.width;

            clickableLinks.forEach(
              ({ rect, url }) => {

                pdf.link(
                  (rect.left - cardRect.left) * scale,
                  (rect.top - cardRect.top) * scale,
                  rect.width * scale,
                  rect.height * scale,
                  { url }
                );

              }
            );

            const blob = pdf.output("blob");

            file = new File(
              [blob],
              `${profileName}.pdf`,
              {
                type: "application/pdf",
              }
            );

          }

          // ==================================================
          // IMAGE FORMAT
          // ==================================================

          else if (format === "image") {

            const imageResponse =
              await fetch(dataUrl);

            const imageBlob =
              await imageResponse.blob();

            file = new File(
              [imageBlob],
              `${profileName}.png`,
              {
                type: "image/png",
              }
            );

          }

          else {

            throw new Error(
              "Unsupported sharing format"
            );

          }

          // Store prepared file for another tap

          setReadyShare({
            id,
            format,
            file,
            linkCopied,
          });

        }

        // ==================================================
        // NATIVE SHARE
        // ==================================================

        const shareData = {
          files: [file],
          text: shareMessage,
          url: profileUrl,
        };

        const canShareFile =
          typeof navigator.share === "function" &&
          (
            typeof navigator.canShare !== "function" ||
            navigator.canShare(shareData)
          );

        if (canShareFile) {

          // File generation may take longer than
          // the browser's sharing permission.

          if (
            !isRetry &&
            navigator.userActivation?.isActive === false
          ) {

            return;

          }

          try {

            await navigator.share(shareData);

            setReadyShare(null);

            return;

          } catch (error) {

            // User cancelled sharing

            if (error.name === "AbortError") {
              return;
            }

            // Ask for another tap if permission expired

            if (
              !isRetry &&
              error.name === "NotAllowedError"
            ) {

              return;

            }

            console.warn(
              "Native sharing failed:",
              error
            );

          }

        }

        // ==================================================
        // DOWNLOAD FALLBACK
        // ==================================================

        const downloadUrl =
          URL.createObjectURL(file);

        const downloadLink =
          document.createElement("a");

        downloadLink.href = downloadUrl;

        downloadLink.download = file.name;

        document.body.appendChild(
          downloadLink
        );

        downloadLink.click();

        downloadLink.remove();

        setTimeout(() => {

          URL.revokeObjectURL(downloadUrl);

        }, 1000);

        setReadyShare(null);

        if (linkCopied) {

          alert(
            `${format === "pdf" ? "PDF" : "Image"} downloaded. Profile link copied to clipboard.`
          );

        } else {

          window.prompt(
            "File downloaded. Copy the following profile link:",
            shareText
          );

        }

      } catch (error) {

        console.error(
          "Profile sharing error:",
          error
        );

        alert(
          "Unable to share the profile. Please try again."
        );

      } finally {

        setSharingProfile(null);

      }

    };










    // ======================================================
    // SHARE PROFILE LINK
    // ======================================================

    const handleShareLink = async () => {

      if (!biodata) {
        return;
      }

      try {

        setSharingProfile("link");

        setReadyShare(null);

        const linkShareData = {
          title: [
            biodata.name,
            biodata.education,
          ]
            .filter(
              (value) =>
                value?.trim() &&
                value.trim().toLowerCase() !== "not specified"
            )
            .join(" - "),

          text: shareMessage,

          url: profileUrl,
        };

        // Open native sharing options

        if (
          typeof navigator.share === "function" &&
          (
            typeof navigator.canShare !== "function" ||
            navigator.canShare(linkShareData)
          )
        ) {

          try {

            await navigator.share(linkShareData);

            return;

          } catch (error) {

            if (error.name === "AbortError") {
              return;
            }

            console.warn(
              "Link sharing unavailable:",
              error
            );

          }

        }

        // Clipboard fallback

        try {

          await navigator.clipboard.writeText(
            shareText
          );

          alert(
            "Profile link copied. You can now paste it into WhatsApp."
          );

        } catch (error) {

          window.prompt(
            "Copy the profile link:",
            shareText
          );

        }

      } finally {

        setSharingProfile(null);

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
      biodata.showWhatsapp === true
    );

  const canViewBiodata =
    Boolean(biodata.biodataPdf) &&
    (
      isAdminView ||
      biodata.showViewPdf === true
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
      biodata.showDownloadPdf === true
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

    if (
      text === "" ||
      text.toLowerCase() === "not specified"
    ) {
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
      value: biodata.profileNumber,
    },

    {
      label: "Gender",
      value: biodata.gender,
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
      value: biodata.placeOfBirth,
    },

    {
      label: "Rashi",
      value: biodata.rashi,
    },

    {
      label: "Gan",
      value: biodata.gan,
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
      value: biodata.height,
    },

    {
      label: "Diet",
      value: biodata.diet,
    },

    {
      label: "Caste",
      value: biodata.caste,
    },

    {
      label: "Subcaste",
      value: biodata.subCaste,
    },

    {
      label: "Mulbaan",
      value: biodata.mulban,
    },

    {
      label: "Ajavar",
      value: biodata.ajavar,
    },

    {
      label: "Nanavar",
      value: biodata.nanavar,
    },

    {
      label: "Marital Status",
      value: biodata.maritalStatus,
    },

    {
      label: "Manglik Status",
      value: biodata.manglikStatus,
    },

    {
      label: "Qualification",
      value: biodata.education,
    },

    {
      label: "Profession",
      value: biodata.occupation,
    },

    {
      label: "Annual Income",
      value:
        biodata.income !== null &&
        biodata.income !== undefined &&
        biodata.income !== ""
          ? `₹${biodata.income} Lakh`
          : "",
    },

    {
      label: "City",
      value: biodata.city,
    },

    {
      label: "State",
      value: biodata.state,
    },

    {
      label: "Father's Occupation",
      value: biodata.fatherOccupation,
    },

    {
      label: "Mother's Occupation",
      value: biodata.motherOccupation,
    },

    {
      label: "Siblings",
      value: biodata.siblings,
    },

    {
      label: "Native Place",
      value: biodata.nativePlace,
    },

    {
      label: "Current Location",
      value: biodata.currentLocation,
    },

    {
      label: "Partner's Preferences",
      value: biodata.partnerPreference,
    },
  ]
    .map((detail) => ({
       ...detail,
      value: displayValue(detail.value),
    }))
    .filter((detail) => detail.value !== "");

    // ======================================================
    // SHARE PROFILE SECTION GROUPING
    // ======================================================

    const careerLabels = [
      "Qualification",
      "Profession",
      "Annual Income",
    ];

    const familyLabels = [
      "Father's Occupation",
      "Mother's Occupation",
      "Siblings",
      "City",
      "State",
    ];

    const personalDetails = profileDetails.filter(
      ({ label }) =>
        label !== "Profile Number" &&
        label !== "Partner's Preferences" &&
        !careerLabels.includes(label) &&
        !familyLabels.includes(label)
    );

    const careerDetails = profileDetails.filter(
      ({ label }) => careerLabels.includes(label)
    );

    const familyDetails = familyLabels
      .map((label) =>
        profileDetails.find(
          (detail) => detail.label === label
        )
      )
      .filter(Boolean);

    const partnerPreference =
      profileDetails.find(
        ({ label }) => label === "Partner's Preferences"
      )?.value || "";







  // ======================================================
  // PROFILE
  // ======================================================

  return (

    <div className="biodata-page">
      {/* ==================================================
          SHAREABLE BIODATA CARD
      ================================================== */}

      <div
        className="share-card-wrapper"
        aria-hidden="true"
      >

        <div
          ref={shareCardRef}
          className="share-profile-card"
        >

          {/* Decorative corners */}

          <img
            src={matrimonialBorder}
            alt=""
            className="share-border-image"
          />

          <div className="share-card-inner">

            {/* Decorative heading */}

            <div className="share-om-heading">

              <span className="share-om-symbol">॥ श्री गणेशाय नमः ॥</span>

            </div>

            <div className="share-card-brand">
              🎊 जायसवाल वैवाहिकी 🎊
            </div>

            <div className="share-card-community">
              [ कलार • कलवार • कलाल ]
            </div>

            <div className="share-gold-divider" />

            {/* Candidate name and profile number */}

            <div className="share-identity-row">

              <h1 className="share-profile-name">
                {biodata.name}
              </h1>

              {displayValue(biodata.profileNumber) && (
                <div className="share-profile-number">
                  Profile Number: {biodata.profileNumber}
                </div>
              )}

            </div>

            {/* Personal information and photo */}

            <div
              className={`share-top-section ${
                personalDetails.length === 0
                  ? "share-top-section-single"
                  : ""
              }`}
            >

              {/* Personal details */}

              {personalDetails.length > 0 && (
                <div className="share-personal-details">

                  <h2 className="share-section-heading">
                    Personal Details
                  </h2>

                  <div className="share-profile-details">

                    {personalDetails.map(({ label, value }) => (
                      <p key={label}>
                        <strong>{label}:</strong>{" "}
                        {value}
                      </p>
                    ))}

                  </div>

                </div>
              )}

              {/* Photograph and clickable link */}

              <div className="share-photo-column">

                {biodata.photo && (
                  <img
                    src={getFileUrl(biodata.photo)}
                    alt={biodata.name}
                    className="share-profile-photo"
                    crossOrigin="anonymous"
                  />
                )}

                <a
                  href={profileUrl}
                  className="share-profile-link"
                  tabIndex={-1}
                >
                  <span className="share-link-invitation">
                    Click Here:
                  </span>

                  <span className="share-link-action">
                    View Profile &amp; Send Biodata →
                  </span>
                </a>

              </div>

            </div>

            {/* Career and education */}

            {careerDetails.length > 0 && (
              <section className="share-detail-section">

                <h2 className="share-section-heading">
                  Career & Education
                </h2>

                <div className="share-profile-details">

                  {careerDetails.map(({ label, value }) => (
                    <p key={label}>
                      <strong>{label}:</strong>{" "}
                      {value}
                    </p>
                  ))}

                </div>

              </section>
            )}

            {/* Family information */}

            {familyDetails.length > 0 && (
              <section className="share-detail-section">

                <h2 className="share-section-heading">
                  Family Details
                </h2>

                <div className="share-profile-details">

                  {familyDetails.map(({ label, value }) => (
                    <p key={label}>
                      <strong>{label}:</strong>{" "}
                      {value}
                    </p>
                  ))}

                </div>

              </section>
            )}

            {/* Partner preferences */}

            {partnerPreference && (
              <section className="share-detail-section">

                <h2 className="share-section-heading">
                  Partner's Preferences
                </h2>

                <p className="share-partner-text">
                  {partnerPreference}
                </p>

              </section>
            )}

            {/* Website footer */}

            <div className="share-card-footer">

              <a
                href="https://jaiswal-vaivaahiki.com/"
                className="share-website-link"
                tabIndex={-1}
              >
                www.jaiswal-vaivaahiki.com
              </a>



            </div>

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
        {isAdminView && displayValue(biodata.contactNumber) && (
          <p>
            <strong>WhatsApp Number:</strong>{" "}
            {biodata.contactNumber}
          </p>
        )}

        </div>

      </div>


      <div className="profile-share-container">

        <div className="profile-share-title">
          Share Profile
        </div>

        <div className="profile-share-section">

          {/* PDF BUTTON */}

          <button
            type="button"
            className="profile-share-btn share-pdf-btn"
            onClick={() => handleShareProfile("pdf")}
            disabled={Boolean(sharingProfile)}
            aria-label="Share profile as PDF"
          >
            <FaFilePdf />

            <span>PDF</span>

          </button>

          {/* IMAGE BUTTON */}

          <button
            type="button"
            className="profile-share-btn share-image-btn"
            onClick={() => handleShareProfile("image")}
            disabled={Boolean(sharingProfile)}
            aria-label="Share profile as image"
          >
            <FaImage />

            <span>Image</span>

          </button>

          {/* LINK BUTTON */}

          <button
            type="button"
            className="profile-share-btn share-link-btn"
            onClick={handleShareLink}
            disabled={Boolean(sharingProfile)}
            aria-label="Share profile link"
          >
            <FaLink />

            <span>Link</span>

          </button>

        </div>

        {/* SHARING STATUS */}

        <div
          className="profile-share-status"
          aria-live="polite"
        >

          {sharingProfile === "pdf" &&
            "Preparing PDF..."}

          {sharingProfile === "image" &&
            "Preparing Image..."}

          {sharingProfile === "link" &&
            "Preparing Link..."}

          {!sharingProfile &&
            readyShare?.id === id &&
            readyShare?.file &&
            `Your ${
              readyShare.format === "pdf"
                ? "PDF"
                : "Image"
            } is ready. Tap the same button again to share.`}

        </div>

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
