import { db } from "./firebase.js";
import { addDoc, collection, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const form = document.getElementById("advertiserForm");
const message = document.getElementById("formMessage");
const submitButton = form?.querySelector('button[type="submit"]');

if (form && message && submitButton) {
  form.addEventListener("submit", async event => {
    event.preventDefault();
    message.textContent = "Inatuma ombi lako...";
    submitButton.disabled = true;

    try {
      const data = new FormData(form);
      const clean = key => String(data.get(key) || "").trim();
      const request = {
        businessName: clean("businessName"),
        contactName: clean("contactName"),
        phone: clean("phone"),
        email: clean("email").toLowerCase(),
        title: clean("title"),
        package: clean("package"),
        position: clean("position"),
        imageUrl: clean("imageUrl"),
        targetUrl: clean("targetUrl"),
        description: clean("description"),
        status: "pending",
        createdAt: serverTimestamp()
      };

      if (request.businessName.length < 2 || request.contactName.length < 2 || request.phone.length < 6 || request.title.length < 3 || request.description.length < 10) {
        throw new Error("Tafadhali jaza taarifa zote muhimu kwa usahihi.");
      }
      if (!['top', 'sidebar'].includes(request.position)) throw new Error("Chagua nafasi ya tangazo.");
      for (const value of [request.imageUrl, request.targetUrl]) {
        if (value) {
          const url = new URL(value);
          if (!['http:', 'https:'].includes(url.protocol)) throw new Error("Tumia kiungo kinachoanza na https:// au http://");
        }
      }

      const ref = await addDoc(collection(db, "advertisingRequests"), request);
      form.reset();
      message.textContent = `Asante! Ombi lako limepokelewa. Namba ya ombi: ${ref.id}. Timu yetu itawasiliana nawe.`;
    } catch (error) {
      console.error("Advertising request failed:", error);
      message.textContent = error.code === "permission-denied"
        ? "Ombi halijatumwa. Mfumo wa Firebase unahitaji kusasishwa na msimamizi. Tafadhali jaribu tena baadaye."
        : "Imeshindikana kutuma ombi: " + error.message;
    } finally {
      submitButton.disabled = false;
    }
  });
}
