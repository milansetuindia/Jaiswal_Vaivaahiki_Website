import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Cropper from "react-easy-crop";
import "./PhotoCrop.css";

function PhotoCrop({ id, file, onChange }) {

  const [imageSrc, setImageSrc] = useState("");
  const [preview, setPreview] = useState("");

  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);

  const [croppedArea, setCroppedArea] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Release unused image URLs

  useEffect(() => {
    return () => {
      if (imageSrc) {
        URL.revokeObjectURL(imageSrc);
      }
    };
  }, [imageSrc]);

  // Cropped photo preview

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }

    const url = URL.createObjectURL(file);
    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Select original photo

  const handleFileChange = (event) => {

    const selectedFile = event.target.files?.[0];

    event.target.value = "";

    if (!selectedFile) return;

    setError("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(selectedFile.type)) {
      setError("Please select a JPG, PNG or WebP image.");
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError("Photo must be 10 MB or smaller.");
      return;
    }

    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedArea(null);

    setImageSrc(URL.createObjectURL(selectedFile));
  };

  // Generate cropped photo

  const handleCropSave = async () => {

    if (!croppedArea || saving) return;

    try {

      setSaving(true);
      setError("");

      const image = new Image();
      image.src = imageSrc;

      await image.decode();

      const canvas = document.createElement("canvas");

      canvas.width = 800;
      canvas.height = 1000;

      const ctx = canvas.getContext("2d");

      if (!ctx) {
        throw new Error("Canvas is unavailable.");
      }

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 800, 1000);

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      ctx.drawImage(
        image,
        croppedArea.x,
        croppedArea.y,
        croppedArea.width,
        croppedArea.height,
        0,
        0,
        800,
        1000
      );

      const blob = await new Promise((resolve, reject) => {

        canvas.toBlob(
          (result) => {
            if (result) {
              resolve(result);
            } else {
              reject(new Error("Image cropping failed."));
            }
          },
          "image/jpeg",
          0.92
        );

      });

      const croppedFile = new File(
        [blob],
        `profile-${Date.now()}.jpg`,
        { type: "image/jpeg" }
      );

      onChange(croppedFile);

      setImageSrc("");

    } catch (err) {

      console.error(err);
      setError("Unable to crop the photo. Please try again.");

    } finally {

      setSaving(false);

    }
  };

  const handleCancel = () => {
    setImageSrc("");
    setError("");
  };

  return (

    <div className="photo-crop-upload">

      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
      />

      {preview && (

        <div className="photo-crop-preview">

          <img
            src={preview}
            alt="Cropped profile preview"
          />

          <p>Profile photo ready to upload</p>

        </div>

      )}

      {error && !imageSrc && (
        <p className="photo-crop-error">{error}</p>
      )}

      {imageSrc && createPortal(

        <div className="photo-crop-overlay">

          <div
            className="photo-crop-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Crop Profile Photo"
          >

            <h2>Crop Profile Photo</h2>

            <p>
              Adjust the photo to fit inside the frame.
            </p>

            <div className="photo-crop-area">

              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={4 / 5}
                minZoom={1}
                maxZoom={3}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_, pixels) =>
                  setCroppedArea(pixels)
                }
              />

            </div>

            <div className="photo-crop-zoom">

              <label>Zoom</label>

              <input
                type="range"
                min="1"
                max="3"
                step="0.01"
                value={zoom}
                onChange={(event) =>
                  setZoom(Number(event.target.value))
                }
                aria-label="Photo zoom"
              />

            </div>

            {error && (
              <p className="photo-crop-error">{error}</p>
            )}

            <div className="photo-crop-actions">

              <button
                type="button"
                className="photo-crop-cancel"
                onClick={handleCancel}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="button"
                className="photo-crop-save"
                onClick={handleCropSave}
                disabled={!croppedArea || saving}
              >
                {saving ? "Saving..." : "Crop & Save"}
              </button>

            </div>

          </div>

        </div>,

        document.body

      )}

    </div>

  );
}

export default PhotoCrop;