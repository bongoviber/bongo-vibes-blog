import { auth, db, ADMIN_UID } from "./firebase.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  getDoc,
  serverTimestamp,
  Timestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";


const $ = id => document.getElementById(id);

let currentAdmin = null;
let convertingRequestId = null;

const message = text => {
  $("adMessage").textContent = text;
};

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
}[c]));


onAuthStateChanged(auth, user => {
  currentAdmin = user && user.uid === ADMIN_UID ? user : null;

  if (currentAdmin) {
    loadAdvertisements();
    loadAdvertisingRequests();
  } else {
    $("advertisementList").textContent = "Admin login required.";

    if ($("advertisingRequestList")) {
      $("advertisingRequestList").textContent = "Admin login required.";
    }
  }
});


// ========================================
// RESET ADVERTISEMENT FORM
// ========================================

function resetAdForm() {
  $("adForm").reset();

  $("adId").value = "";
  convertingRequestId = null;

  $("adActive").checked = true;

  if ($("adType")) $("adType").value = "direct";
  if ($("adNetwork")) $("adNetwork").value = "";
  if ($("adSenseClient")) $("adSenseClient").value = "";
  if ($("adSenseSlot")) $("adSenseSlot").value = "";

  $("adFormHeading").textContent = "➕ Create advertisement";
  $("adSaveBtn").textContent = "Publish advertisement →";

  message("");
}

$("adResetBtn").addEventListener("click", resetAdForm);

$("refreshAds").addEventListener("click", loadAdvertisements);

$("refreshAdRequests")?.addEventListener("click", loadAdvertisingRequests);


// ========================================
// REQUEST DATE
// ========================================

function requestDate(value) {
  const date = value?.toDate
    ? value.toDate()
    : value
      ? new Date(value)
      : null;

  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleString()
    : "Date unavailable";
}


// ========================================
// LOAD ADVERTISING REQUESTS
// ========================================

async function loadAdvertisingRequests() {
  if (!currentAdmin || !$("advertisingRequestList")) return;

  const host = $("advertisingRequestList");

  host.textContent = "Loading advertising requests...";

  try {
    const snapshot = await getDocs(
      collection(db, "advertisingRequests")
    );

    const requests = snapshot.docs
      .map(item => ({
        id: item.id,
        ...item.data()
      }))
      .sort((a, b) =>
        (b.createdAt?.toMillis?.() || 0) -
        (a.createdAt?.toMillis?.() || 0)
      );

    $("pendingAdRequests").textContent =
      requests.filter(r => (r.status || "pending") === "pending").length;

    $("reviewedAdRequests").textContent =
      requests.filter(r =>
        [
          "contacted",
          "negotiating",
          "approved",
          "awaiting_payment",
          "rejected"
        ].includes(r.status)
      ).length;

    $("convertedAdRequests").textContent =
      requests.filter(r =>
        ["converted", "active"].includes(r.status)
      ).length;

    if (!requests.length) {
      host.innerHTML =
        "<p class='muted'>No advertising requests have been submitted yet.</p>";
      return;
    }

    host.innerHTML = requests.map(r => {

      const digits = String(r.phone || "").replace(/\D/g, "");

      const whatsappNumber = digits.startsWith("0")
        ? "255" + digits.slice(1)
        : digits;

      const whatsappText = encodeURIComponent(
        `Habari ${r.contactName || ""}, tunakufuatilia kuhusu ombi lako la tangazo la ${r.businessName || ""} kupitia Bongo Vibes Blog.`
      );

      const paymentText = encodeURIComponent(
        `Habari ${r.contactName || ""}, kuhusu tangazo lako la ${r.businessName || ""} kwenye Bongo Vibes Blog. Kiasi kilichokubaliwa: TZS ${Number(r.agreedAmountTZS || 0).toLocaleString("en-US")}. Maelekezo ya malipo: ${r.paymentInstructions || ""}. Tafadhali tuma uthibitisho baada ya kulipa.`
      );

      const canPrepare =
        r.paymentStatus === "paid" &&
        r.status !== "converted";

      return `
        <article class="request-card">

          <h4>${esc(r.businessName)} — ${esc(r.title)}</h4>

          <span class="request-status">
            ${esc((r.status || "pending").replaceAll("_", " "))}
          </span>

          <p>
            <strong>Contact:</strong>
            ${esc(r.contactName)} ·
            ${esc(r.phone)} ·
            ${esc(r.email || "No email provided")}
          </p>

          <p>
            <strong>Package:</strong>
            ${esc(r.package || "Not selected")}
            ·
            <strong>Position:</strong>
            ${esc(r.position || "Not selected")}
          </p>

          <p>
            <strong>Description:</strong>
            ${esc(r.description)}
          </p>

          ${r.imageUrl ? `
            <p>
              <strong>Banner:</strong>
              <a href="${esc(r.imageUrl)}" target="_blank" rel="noopener">
                View image URL
              </a>
            </p>
          ` : ""}

          ${r.targetUrl ? `
            <p>
              <strong>Destination:</strong>
              <a href="${esc(r.targetUrl)}" target="_blank" rel="noopener">
                Open advertiser link
              </a>
            </p>
          ` : ""}

          ${r.agreedAmountTZS ? `
            <p>
              <strong>Agreed amount:</strong>
              TZS ${Number(r.agreedAmountTZS).toLocaleString("en-US")}
            </p>
          ` : ""}

          ${r.paymentInstructions ? `
            <p>
              <strong>Payment instructions sent:</strong>
              ${esc(r.paymentInstructions)}
            </p>
          ` : ""}

          <p>
            <strong>Payment:</strong>
            ${esc(r.paymentStatus || "not requested")}
            ${r.paymentMethod ? ` · ${esc(r.paymentMethod)}` : ""}
            ${r.paymentReference ? ` · Ref: ${esc(r.paymentReference)}` : ""}
          </p>

          <p class="muted">
            Received: ${esc(requestDate(r.createdAt))}
            · Request ID: ${esc(r.id)}
          </p>

          <div class="request-actions">

            <a class="request-link"
              href="tel:${esc(String(r.phone || "").replace(/[^+\\d]/g, ""))}">
              Call advertiser
            </a>

            ${whatsappNumber ? `
              <a class="request-link whatsapp-link"
                href="https://wa.me/${esc(whatsappNumber)}?text=${whatsappText}"
                target="_blank" rel="noopener">
                WhatsApp
              </a>
            ` : ""}

            ${whatsappNumber && r.status === "awaiting_payment" ? `
              <a class="request-link payment-link"
                href="https://wa.me/${esc(whatsappNumber)}?text=${paymentText}"
                target="_blank" rel="noopener">
                Send payment details
              </a>
            ` : ""}

            ${["pending"].includes(r.status || "pending") ? `
              <button class="review-request"
                type="button"
                data-contact-request="${esc(r.id)}">
                Mark contacted
              </button>
            ` : ""}

            ${r.status === "contacted" ? `
              <button class="review-request"
                type="button"
                data-negotiate-request="${esc(r.id)}">
                Negotiation started
              </button>
            ` : ""}

            ${["contacted", "negotiating"].includes(r.status) ? `
              <button class="review-request"
                type="button"
                data-payment-request="${esc(r.id)}">
                Agree price & send payment instructions
              </button>
            ` : ""}

            ${r.status === "awaiting_payment" && r.paymentStatus !== "paid" ? `
              <button class="paid-request"
                type="button"
                data-paid-request="${esc(r.id)}">
                Verify & record payment
              </button>
            ` : ""}

            ${canPrepare ? `
              <button class="prepare-request"
                type="button"
                data-prepare-request="${esc(r.id)}">
                Prepare advertisement
              </button>
            ` : ""}

            ${!["rejected", "converted"].includes(r.status) ? `
              <button class="reject-request"
                type="button"
                data-reject-request="${esc(r.id)}">
                Reject
              </button>
            ` : ""}

          </div>
        </article>
      `;

    }).join("");

    host.querySelectorAll("[data-prepare-request]")
      .forEach(b => b.addEventListener("click", () =>
        prepareAdvertisementFromRequest(b.dataset.prepareRequest)
      ));

    host.querySelectorAll("[data-contact-request]")
      .forEach(b => b.addEventListener("click", () =>
        updateRequestStatus(b.dataset.contactRequest, "contacted")
      ));

    host.querySelectorAll("[data-negotiate-request]")
      .forEach(b => b.addEventListener("click", () =>
        updateRequestStatus(b.dataset.negotiateRequest, "negotiating")
      ));

    host.querySelectorAll("[data-payment-request]")
      .forEach(b => b.addEventListener("click", () =>
        setPaymentRequest(b.dataset.paymentRequest)
      ));

    host.querySelectorAll("[data-paid-request]")
      .forEach(b => b.addEventListener("click", () =>
        recordAdvertiserPayment(b.dataset.paidRequest)
      ));

    host.querySelectorAll("[data-reject-request]")
      .forEach(b => b.addEventListener("click", () =>
        updateRequestStatus(b.dataset.rejectRequest, "rejected")
      ));

  } catch (error) {
    console.error(error);
    host.textContent = "Unable to load requests: " + error.message;
  }
}


// ========================================
// UPDATE REQUEST STATUS
// ========================================

async function updateRequestStatus(id, status) {
  if (!currentAdmin) return;

  try {
    await updateDoc(
      doc(db, "advertisingRequests", id),
      {
        status,
        reviewedAt: serverTimestamp()
      }
    );

    await loadAdvertisingRequests();

  } catch (error) {
    alert("Could not update request: " + error.message);
  }
}


// ========================================
// AGREE PRICE AND SEND PAYMENT DETAILS
// ========================================

async function setPaymentRequest(id) {
  if (!currentAdmin) return;

  const amountText = prompt(
    "Enter the agreed advertising price in TZS (numbers only):"
  );

  if (amountText === null) return;

  const amount = Number(amountText.replace(/[, ]/g, ""));

  if (!Number.isFinite(amount) || amount <= 0) {
    alert("Enter a valid amount greater than zero.");
    return;
  }

  const instructions = prompt(
    "Enter payment instructions to share with the advertiser (mobile money number/name/reference):"
  );

  if (instructions === null || !instructions.trim()) {
    alert("Payment instructions are required.");
    return;
  }

  try {
    await updateDoc(
      doc(db, "advertisingRequests", id),
      {
        status: "awaiting_payment",
        paymentStatus: "unpaid",
        agreedAmountTZS: amount,
        paymentInstructions: instructions.trim(),
        paymentInstructionsSentAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }
    );

    await loadAdvertisingRequests();

    alert(
      "Agreed price and payment instructions saved. Send the instructions to the advertiser by WhatsApp or phone."
    );

  } catch (error) {
    alert("Could not save payment instructions: " + error.message);
  }
}


// ========================================
// VERIFY ADVERTISER PAYMENT
// ========================================

async function recordAdvertiserPayment(id) {
  if (!currentAdmin) return;

  const confirmed = confirm(
    "Have you personally checked your mobile-money/bank statement and confirmed that the full payment has arrived? Only continue if the money is received."
  );

  if (!confirmed) return;

  const method = prompt(
    "Payment method (M-Pesa, Airtel Money, Mixx by Yas, HaloPesa, bank, other):"
  );

  if (!method || !method.trim()) return;

  const reference = prompt(
    "Enter the transaction/reference number:"
  );

  if (!reference || !reference.trim()) {
    alert("A transaction reference is required for your records.");
    return;
  }

  try {
    await updateDoc(
      doc(db, "advertisingRequests", id),
      {
        status: "paid",
        paymentStatus: "paid",
        paymentMethod: method.trim(),
        paymentReference: reference.trim(),
        paymentVerifiedAt: serverTimestamp(),
        paymentVerifiedBy: currentAdmin.uid,
        updatedAt: serverTimestamp()
      }
    );

    await loadAdvertisingRequests();

    alert(
      "Payment recorded as verified. You can now prepare the advertisement campaign."
    );

  } catch (error) {
    alert("Could not record payment: " + error.message);
  }
}


// ========================================
// PREPARE CAMPAIGN FROM ADVERTISER REQUEST
// ========================================

async function prepareAdvertisementFromRequest(id) {
  if (!currentAdmin) return;

  try {
    const snapshot = await getDoc(
      doc(db, "advertisingRequests", id)
    );

    if (!snapshot.exists()) return;

    const r = snapshot.data();

    if (r.paymentStatus !== "paid") {
      alert(
        "Verify and record the advertiser payment before preparing the campaign."
      );
      return;
    }

    convertingRequestId = id;

    $("adId").value = "";
    $("adBusiness").value = r.businessName || "";
    $("adTitle").value = r.title || "";
    $("adDescription").value = r.description || "";
    $("adImageUrl").value = r.imageUrl || "";
    $("adLink").value = r.targetUrl || "";

    $("adPosition").value =
      r.position === "sidebar" ? "sidebar" : "top";

    if ($("adType")) $("adType").value = "direct";
    if ($("adNetwork")) $("adNetwork").value = "";
    if ($("adSenseClient")) $("adSenseClient").value = "";
    if ($("adSenseSlot")) $("adSenseSlot").value = "";

    const today = new Date();

    const plus30 = new Date(today);
    plus30.setDate(plus30.getDate() + 30);

    const toInput = d =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

    $("adStart").value = toInput(today);
    $("adEnd").value = toInput(plus30);

    $("adActive").checked = false;

    $("adFormHeading").textContent =
      "➕ Create campaign from advertiser request";

    $("adSaveBtn").textContent = "Save campaign →";

    message(
      "Payment is recorded. Confirm the campaign dates and details. Keep it inactive until you are ready to publish."
    );

    $("adForm").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  } catch (error) {
    alert("Could not prepare advertisement: " + error.message);
  }
}


// ========================================
// DATE CONVERSION
// ========================================

function dateToTimestamp(dateString, addDay = false) {
  const [year, month, day] = dateString.split("-").map(Number);

  const date = new Date(year, month - 1, day);

  if (addDay) date.setDate(date.getDate() + 1);

  return Timestamp.fromDate(date);
}


// ========================================
// LOAD ADVERTISEMENTS
// ========================================

async function loadAdvertisements() {
  if (!currentAdmin) return;

  $("advertisementList").textContent = "Loading advertisements...";

  try {
    const snapshot = await getDocs(
      collection(db, "advertisements")
    );

    const ads = snapshot.docs.map(item => ({
      id: item.id,
      ...item.data()
    }));

    const now = new Date();

    const active = ads.filter(ad =>
      ad.active &&
      ad.endAtExclusive?.toDate &&
      ad.endAtExclusive.toDate() > now &&
      ad.startAt?.toDate &&
      ad.startAt.toDate() <= now
    );

    const expired = ads.filter(ad =>
      ad.endAtExclusive?.toDate &&
      ad.endAtExclusive.toDate() <= now
    );

    $("activeAds").textContent = active.length;
    $("expiredAds").textContent = expired.length;
    $("totalAds").textContent = ads.length;

    if (!ads.length) {
      $("advertisementList").innerHTML =
        "<p class='muted'>No advertisements yet.</p>";
      return;
    }

    $("advertisementList").innerHTML = ads.map(ad => {

      const status =
        ad.endAtExclusive?.toDate &&
        ad.endAtExclusive.toDate() <= new Date()
          ? "Expired (hidden from visitors)"
          : ad.active &&
            ad.startAt?.toDate &&
            ad.startAt.toDate() > new Date()
              ? "Scheduled"
              : ad.active
                ? "Active"
                : "Paused";

      return `
        <div class="ad-item">

          ${ad.imageUrl ? `
            <img
              src="${esc(ad.imageUrl)}"
              alt="Advertisement banner"
              loading="lazy">
          ` : ""}

          <h3>${esc(ad.business)}</h3>

          <p>${esc(ad.title)}</p>

          <p>
            Type: ${esc(ad.adType || "direct")}
          </p>

          <p>
            Placement: ${esc(ad.position || "top")}
          </p>

          ${ad.network ? `
            <p>Network: ${esc(ad.network)}</p>
          ` : ""}

          <p>
            ${esc(ad.startDate)} → ${esc(ad.endDate)}
          </p>

          <span class="ad-status">
            ${status}
          </span>

          <div>

            <button
              type="button"
              data-edit-ad="${esc(ad.id)}">
              Edit
            </button>

            <button
              type="button"
              data-toggle-ad="${esc(ad.id)}">
              ${ad.active ? "Pause" : "Activate"}
            </button>

            <button
              type="button"
              data-delete-ad="${esc(ad.id)}">
              Delete
            </button>

          </div>
        </div>
      `;

    }).join("");

    $("advertisementList")
      .querySelectorAll("[data-edit-ad]")
      .forEach(b =>
        b.addEventListener("click", () =>
          editAdvertisement(b.dataset.editAd)
        )
      );

    $("advertisementList")
      .querySelectorAll("[data-toggle-ad]")
      .forEach(b =>
        b.addEventListener("click", () =>
          toggleAdvertisement(b.dataset.toggleAd)
        )
      );

    $("advertisementList")
      .querySelectorAll("[data-delete-ad]")
      .forEach(b =>
        b.addEventListener("click", () =>
          removeAdvertisement(b.dataset.deleteAd)
        )
      );

  } catch (error) {
    console.error(error);

    $("advertisementList").textContent =
      "Error: " + error.message;
  }
}


// ========================================
// EDIT ADVERTISEMENT
// ========================================

async function editAdvertisement(id) {
  try {
    const snapshot = await getDoc(
      doc(db, "advertisements", id)
    );

    if (!snapshot.exists()) return;

    const ad = snapshot.data();

    $("adId").value = id;
    $("adBusiness").value = ad.business || "";
    $("adTitle").value = ad.title || "";
    $("adDescription").value = ad.description || "";
    $("adImageUrl").value = ad.imageUrl || "";
    $("adLink").value = ad.link || "";

    $("adPosition").value = ad.position || "top";

    if ($("adType")) {
      $("adType").value = ad.adType || "direct";
    }

    if ($("adNetwork")) {
      $("adNetwork").value = ad.network || "";
    }

    if ($("adSenseClient")) {
      $("adSenseClient").value = ad.adSenseClient || "";
    }

    if ($("adSenseSlot")) {
      $("adSenseSlot").value = ad.adSenseSlot || "";
    }

    $("adStart").value = ad.startDate || "";
    $("adEnd").value = ad.endDate || "";

    $("adActive").checked = !!ad.active;

    $("adFormHeading").textContent =
      "✏️ Edit advertisement";

    $("adSaveBtn").textContent = "Save changes →";

    $("adForm").scrollIntoView({
      behavior: "smooth"
    });

  } catch (error) {
    alert(error.message);
  }
}


// ========================================
// ACTIVATE / PAUSE ADVERTISEMENT
// ========================================

async function toggleAdvertisement(id) {
  if (!currentAdmin) return;

  try {
    const adRef = doc(db, "advertisements", id);

    const snapshot = await getDoc(adRef);

    if (!snapshot.exists()) return;

    await updateDoc(adRef, {
      active: !snapshot.data().active,
      updatedAt: serverTimestamp()
    });

    await loadAdvertisements();

  } catch (error) {
    alert("Update failed: " + error.message);
  }
}


// ========================================
// DELETE ADVERTISEMENT
// ========================================

async function removeAdvertisement(id) {
  if (
    !currentAdmin ||
    !confirm("Delete this advertisement?")
  ) return;

  try {
    await deleteDoc(
      doc(db, "advertisements", id)
    );

    await loadAdvertisements();

  } catch (error) {
    alert("Delete failed: " + error.message);
  }
}


// ========================================
// SAVE ADVERTISEMENT / HYBRID AD SYSTEM
// ========================================

$("adForm").addEventListener("submit", async event => {

  event.preventDefault();

  if (!currentAdmin) {
    message("Admin access required.");
    return;
  }

  const button = $("adSaveBtn");

  button.disabled = true;

  message("Saving advertisement...");

  try {

    const business = $("adBusiness").value.trim();
    const title = $("adTitle").value.trim();
    const link = $("adLink").value.trim();
    const imageUrl = $("adImageUrl").value.trim();

    const startDate = $("adStart").value;
    const endDate = $("adEnd").value;

    const adType = $("adType")?.value || "direct";

    const network = $("adNetwork")?.value || "";

    const adSenseClient =
      $("adSenseClient")?.value.trim() || "";

    const adSenseSlot =
      $("adSenseSlot")?.value.trim() || "";


    // REQUIRED FIELDS

    if (!title) {
      throw new Error("Enter an advertisement title.");
    }

    if (!startDate || !endDate || endDate < startDate) {
      throw new Error(
        "Choose valid dates; expiry cannot be before start date."
      );
    }


    // URL VALIDATION

    for (const value of [link, imageUrl]) {

      if (!value) continue;

      let url;

      try {
        url = new URL(value);
      } catch {
        throw new Error(
          "Enter a valid URL or leave the field blank."
        );
      }

      if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error(
          "Use valid HTTP or HTTPS URLs."
        );
      }
    }


    // ADSENSE VALIDATION

    if (adType === "adsense") {

      if (!/^ca-pub-\d+$/.test(adSenseClient)) {
        throw new Error(
          "Enter a valid AdSense Publisher ID."
        );
      }

      if (!/^\d+$/.test(adSenseSlot)) {
        throw new Error(
          "Enter a valid AdSense Ad Slot."
        );
      }
    }


    // AFFILIATE VALIDATION

    if (adType === "affiliate" && !link) {
      throw new Error(
        "Affiliate advertisements require a product tracking link."
      );
    }


    // SAVE TO FIRESTORE

    const data = {

      business,
      title,

      description:
        $("adDescription").value.trim(),

      link,
      imageUrl,

      // HYBRID ADVERTISEMENT TYPE
      adType,

      // AFFILIATE NETWORK
      network,

      // GOOGLE ADSENSE
      adSenseClient,
      adSenseSlot,

      // PLACEMENT
      position: $("adPosition").value,

      // CAMPAIGN DATES
      startDate,
      endDate,

      startAt: dateToTimestamp(startDate),

      endAtExclusive: dateToTimestamp(
        endDate,
        true
      ),

      // CAMPAIGN STATUS
      active: convertingRequestId
        ? false
        : $("adActive").checked,

      updatedAt: serverTimestamp()

    };


    const id = $("adId").value;

    if (id) {

      await updateDoc(
        doc(db, "advertisements", id),
        data
      );

    } else {

      data.createdAt = serverTimestamp();

      await addDoc(
        collection(db, "advertisements"),
        data
      );

    }


    // COMPLETE ADVERTISER REQUEST CONVERSION

    if (convertingRequestId) {

      await updateDoc(
        doc(db, "advertisingRequests", convertingRequestId),
        {
          status: "converted",
          campaignCreatedAt: serverTimestamp()
        }
      );

    }


    const wasFromRequest = !!convertingRequestId;

    resetAdForm();

    message(
      wasFromRequest
        ? "Advertisement campaign saved inactive. Review it in the campaign list and activate when ready."
        : "Advertisement saved successfully."
    );

    await loadAdvertisements();

    await loadAdvertisingRequests();

  } catch (error) {

    console.error(error);

    message("Error: " + error.message);

  } finally {

    button.disabled = false;

  }

});