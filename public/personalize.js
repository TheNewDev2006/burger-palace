(function () {
  // Cynix Inc personalization script — restores the URL-param personalization
  // feature that the original Laravel backend provided, entirely client-side.
  // Reads window.CYNIX_DEFAULTS (set per-page) for the baked-in fallback values.
  var params = new URLSearchParams(window.location.search);
  var shortMap = {
    bn: "business_name",
    e: "email",
    p: "phone",
    a: "address",
    t: "tagline",
    logo: "logo",
    fb: "facebook",
    tw: "twitter",
    li: "linkedin",
    ig: "instagram",
  };

  var defaults = window.CYNIX_DEFAULTS || {};
  var values = {};
  var hasAny = false;
  Object.keys(shortMap).forEach(function (short) {
    var key = shortMap[short];
    var v = params.get(short);
    if (v !== null && v !== "") {
      values[key] = v;
      hasAny = true;
    }
  });
  if (!hasAny) return; // nothing to personalize, keep the baked-in defaults

  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  // 1. Replace plain-text occurrences of default values (business name,
  //    email, phone, address, tagline) anywhere in the visible text.
  var textReplacements = [];
  ["business_name", "email", "phone", "address", "tagline"].forEach(function (key) {
    if (values[key] && defaults[key]) {
      textReplacements.push([defaults[key], values[key]]);
    }
  });

  if (textReplacements.length) {
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var node;
    var nodes = [];
    while ((node = walker.nextNode())) nodes.push(node);
    nodes.forEach(function (n) {
      var text = n.nodeValue;
      var changed = false;
      textReplacements.forEach(function (pair) {
        if (text.indexOf(pair[0]) !== -1) {
          text = text.split(pair[0]).join(pair[1]);
          changed = true;
        }
      });
      if (changed) n.nodeValue = text;
    });
  }

  // 2. Title tag
  if (values.business_name && defaults.business_name) {
    document.title = document.title.split(defaults.business_name).join(values.business_name);
  }

  // 3. Meta description
  var metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) {
    var content = metaDesc.getAttribute("content") || "";
    textReplacements.forEach(function (pair) {
      content = content.split(pair[0]).join(pair[1]);
    });
    metaDesc.setAttribute("content", content);
  }

  // 4. mailto: / callto: links
  if (values.email) {
    document.querySelectorAll('a[href^="mailto:"]').forEach(function (a) {
      a.setAttribute("href", "mailto:" + values.email);
    });
  }
  if (values.phone) {
    document.querySelectorAll('a[href^="callto:"]').forEach(function (a) {
      a.setAttribute("href", "callto:" + values.phone);
    });
  }

  // 5. Social links — match by the icon class inside the anchor
  var socialIconMap = {
    facebook: "fa-facebook-f",
    twitter: "fa-twitter",
    linkedin: "fa-linkedin-in",
    instagram: "fa-instagram",
  };
  Object.keys(socialIconMap).forEach(function (key) {
    if (!values[key]) return;
    document.querySelectorAll("a i." + socialIconMap[key]).forEach(function (icon) {
      var a = icon.closest("a");
      if (a) a.setAttribute("href", values[key]);
    });
  });

  // 6. Logo — swap any element carrying data-cynix-logo (text logo) for an <img>
  if (values.logo) {
    document.querySelectorAll("[data-cynix-logo]").forEach(function (el) {
      var img = document.createElement("img");
      img.src = values.logo;
      img.alt = values.business_name || defaults.business_name || "Logo";
      img.style.maxHeight = "50px";
      el.replaceWith(img);
    });
  }
})();
