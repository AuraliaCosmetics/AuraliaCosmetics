/* Trang chi tiết bài viết: post.html?id=... (đọc từ Firebase) */

function escapeHtml(text) {

    const div = document.createElement("div");

    div.textContent = text;

    return div.innerHTML;

}

async function renderPost() {

    const box = document.getElementById("postContent");

    const id = new URLSearchParams(location.search).get("id");

    box.innerHTML = `<div class="post-notfound">Đang tải bài viết...</div>`;

    let post = null;

    try {

        if (id) {

            const doc = await db.collection("posts").doc(id).get();

            if (doc.exists) post = doc.data();

        }

    } catch (error) {

        console.error(error);

    }

    if (!post) {

        box.innerHTML = `
            <div class="post-notfound">
                Không tìm thấy bài viết này (có thể đã bị xóa).
            </div>
        `;

        return;

    }

    document.title = post.title + " | AuraliaCosmetics";

    box.innerHTML = `
        <div class="post-meta">
            ${escapeHtml(post.author)} · ${escapeHtml(post.date)}
        </div>

        <h1 class="post-title">${escapeHtml(post.title)}</h1>

        ${renderGallery(post)}

        <div class="post-body">${renderContent(post)}</div>
    `;

}

function getCovers(post) {

    if (Array.isArray(post.images) && post.images.length) return post.images;

    return post.image ? [post.image] : [];

}

function renderGallery(post) {

    const covers = getCovers(post);

    if (!covers.length) return "";

    const alt = escapeHtml(post.title);

    if (covers.length === 1) {

        return `<img class="post-cover" src="${covers[0]}" alt="${alt}">`;

    }

    const thumbs = covers.map((src, i) => `
        <img class="gallery-thumb${i === 0 ? " active" : ""}"
             src="${src}" alt="${alt}"
             onclick="showCover(${i})">
    `).join("");

    return `
        <div class="post-gallery">
            <img id="galleryMain" class="post-cover" src="${covers[0]}" alt="${alt}">
            <div class="gallery-thumbs">${thumbs}</div>
        </div>
    `;

}

function showCover(index) {

    const thumbs = document.querySelectorAll(".gallery-thumb");

    document.getElementById("galleryMain").src = thumbs[index].src;

    thumbs.forEach((t, i) => t.classList.toggle("active", i === index));

}

/* Nội dung lưu dạng văn bản: dòng "## ", "### ", "#### " = H2, H3, H4.
   H1 là tiêu đề bài (post-title). Các dòng còn lại là đoạn văn <p>. */
function renderContent(post) {

    const images = post.contentImages || [];

    function withImages(text) {

        return escapeHtml(text).replace(
            /\[\[img:(\d+)\]\]/g,
            function(_, n) {

                const src = images[Number(n)];

                return src
                    ? `<img class="post-inline-img" src="${src}" alt="">`
                    : "";

            }
        );

    }

    let out = "";

    let buf = [];

    function flush() {

        const text = buf.join("\n").replace(/^\n+|\n+$/g, "");

        if (text) out += `<p class="post-p">${withImages(text)}</p>`;

        buf = [];

    }

    (post.content || "").split("\n").forEach(function(line) {

        const m = line.match(/^(#{2,4})\s+(.+)$/);

        if (m) {

            flush();

            const level = m[1].length;

            const text = m[2].replace(/\[\[img:\d+\]\]/g, "").trim();

            if (text) {

                out += `<h${level} class="post-h post-h${level}">${escapeHtml(text)}</h${level}>`;

            }

        } else {

            buf.push(line);

        }

    });

    flush();

    return out;

}

document.addEventListener("DOMContentLoaded", renderPost);
