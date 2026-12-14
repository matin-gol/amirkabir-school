/*
  script.js
  JavaScript صفحه عمومی سایت هنرستان

  دریافت اطلاعات از API:
  GET /api/public/site
*/

(() => {
    'use strict';

    // آدرس سرور بک‌اند
    const API_BASE_URL = '';
    const SITE_ENDPOINT = `${API_BASE_URL}/api/public/site`;

    // انتخاب عناصر HTML با ID
    const $ = (id) => document.getElementById(id);

    // بررسی خالی نبودن متن
    const hasText = (value) =>
        typeof value === 'string' && value.trim().length > 0;

    // قرار دادن متن در HTML
    const setText = (id, value) => {
        const element = $(id);

        if (!element) return false;

        if (!hasText(value)) {
            element.textContent = '';
            return false;
        }

        element.textContent = value.trim();
        return true;
    };

    // بررسی امن بودن آدرس تصاویر و لینک‌ها
    const safeUrl = (value) => {
        if (!hasText(value)) return '';

        try {
            const url = new URL(value.trim(), window.location.origin);

            if (!['http:', 'https:'].includes(url.protocol)) {
                return '';
            }

            return url.href;
        } catch {
            return '';
        }
    };

    // نمایش تصویر
    const setImage = (imageId, wrapperId, url, altText = '') => {
        const image = $(imageId);
        const wrapper = $(wrapperId);

        if (!image || !wrapper) return false;

        const validUrl = safeUrl(url);

        if (!validUrl) {
            image.removeAttribute('src');
            image.alt = '';
            wrapper.hidden = true;
            return false;
        }

        image.src = validUrl;
        image.alt = hasText(altText) ? altText.trim() : '';

        wrapper.hidden = false;

        return true;
    };

    // نمایش یا مخفی کردن یک بخش
    const showIf = (id, shouldShow) => {
        const element = $(id);

        if (element) {
            element.hidden = !shouldShow;
        }
    };

    // ساخت لینک منو
    const addNavLink = (container, sectionId, label) => {
        if (!container || !hasText(label)) return;

        const link = document.createElement('a');

        link.href = `#${sectionId}`;
        link.textContent = label.trim();

        container.appendChild(link);
    };

    // ساخت کارت اطلاعات
    const createCard = (item, options = {}) => {
        if (!item || typeof item !== 'object') {
            return null;
        }

        const title = item.title || item.name || '';
        const description = item.description || item.summary || '';
        const imageUrl = safeUrl(item.imageUrl || item.image || '');
        const date = item.date || '';

        // اگر کارت هیچ اطلاعاتی نداشت، ساخته نشود
        if (
            !hasText(title) &&
            !hasText(description) &&
            !imageUrl
        ) {
            return null;
        }

        const card = document.createElement('article');

        card.className = 'card';

        // تصویر کارت
        if (imageUrl) {
            const image = document.createElement('img');

            image.src = imageUrl;
            image.alt = hasText(title) ? title.trim() : '';
            image.loading = 'lazy';

            card.appendChild(image);
        }

        const content = document.createElement('div');

        content.className = 'card-content';

        // عنوان
        if (hasText(title)) {
            const heading = document.createElement('h3');

            heading.textContent = title.trim();

            content.appendChild(heading);
        }

        // تاریخ خبر
        if (hasText(date) && options.showDate) {
            const dateElement = document.createElement('small');

            dateElement.textContent = date.trim();

            content.appendChild(dateElement);
        }

        // توضیحات
        if (hasText(description)) {
            const paragraph = document.createElement('p');

            paragraph.textContent = description.trim();

            content.appendChild(paragraph);
        }

        card.appendChild(content);

        return card;
    };

    // نمایش مجموعه کارت‌ها
    const renderCards = (containerId, items, options = {}) => {
        const container = $(containerId);

        if (!container) return 0;

        container.replaceChildren();

        if (!Array.isArray(items)) {
            return 0;
        }

        let count = 0;

        items.forEach((item) => {
            const card = createCard(item, options);

            if (card) {
                container.appendChild(card);
                count++;
            }
        });

        return count;
    };

    // نمایش عنوان و زیرعنوان بخش‌ها
    const renderSectionTitle = (prefix, data = {}) => {
        const headingShown = setText(
            `${prefix}-heading`,
            data.heading || ''
        );

        const subheadingShown = setText(
            `${prefix}-subheading`,
            data.subheading || ''
        );

        return headingShown || subheadingShown;
    };

    // نمایش تمام اطلاعات سایت
    const renderSite = (data) => {
        if (!data || typeof data !== 'object') {
            return;
        }

        // -------------------------
        // نام هنرستان
        // -------------------------

        const schoolName = data.schoolName || '';

        const hasSchoolName = setText(
            'school-name',
            schoolName
        );

        setText('hero-school-name', schoolName);
        setText('footer-school-name', schoolName);

        showIf('school-logo', hasSchoolName);

        // -------------------------
        // بخش ابتدایی سایت
        // -------------------------

        const hero = data.hero || {};

        const heroDescription = setText(
            'hero-description',
            hero.description || ''
        );

        const heroImageShown = setImage(
            'hero-image',
            'hero-image-wrapper',
            hero.imageUrl,
            schoolName
        );

        const heroButton = $('hero-button');

        if (heroButton && hasText(hero.buttonText)) {
            heroButton.textContent = hero.buttonText.trim();
            heroButton.hidden = false;
        } else if (heroButton) {
            heroButton.hidden = true;
        }

        showIf(
            'home',
            hasSchoolName ||
            heroDescription ||
            heroImageShown
        );

        // -------------------------
        // درباره هنرستان
        // -------------------------

        const about = data.about || {};

        const aboutHeading = setText(
            'about-heading',
            about.heading || ''
        );

        const aboutSubheading = setText(
            'about-subheading',
            about.subheading || ''
        );

        const aboutTitle = setText(
            'about-title',
            about.title || ''
        );

        const aboutDescription = setText(
            'about-description',
            about.description || ''
        );

        const aboutImageShown = setImage(
            'about-image',
            'about-image-wrapper',
            about.imageUrl,
            about.title || schoolName
        );

        showIf(
            'about',
            aboutHeading ||
            aboutSubheading ||
            aboutTitle ||
            aboutDescription ||
            aboutImageShown
        );

        // -------------------------
        // رشته‌های هنرستان
        // -------------------------

        const majorsCount = renderCards(
            'majors-container',
            data.majors
        );

        // -------------------------
        // کارآگاه‌های هنرستان
        // -------------------------

        const detectivesCount = renderCards(
            'detectives-container',
            data.detectives
        );

        // -------------------------
        // کارکنان هنرستان
        // -------------------------

        const staffCount = renderCards(
            'staff-container',
            data.staff
        );

        // -------------------------
        // اخبار و اطلاعیه‌ها
        // -------------------------

        const newsCount = renderCards(
            'news-container',
            data.news,
            { showDate: true }
        );

        // عنوان بخش‌ها
        const majorsTitle = renderSectionTitle(
            'majors',
            data.majorsSection || {}
        );

        const detectivesTitle = renderSectionTitle(
            'detectives',
            data.detectivesSection || {}
        );

        const staffTitle = renderSectionTitle(
            'staff',
            data.staffSection || {}
        );

        const newsTitle = renderSectionTitle(
            'news',
            data.newsSection || {}
        );

        // نمایش بخش‌ها در صورت وجود اطلاعات
        showIf('majors', majorsCount > 0 || majorsTitle);

        showIf(
            'detectives',
            detectivesCount > 0 || detectivesTitle
        );

        showIf('staff', staffCount > 0 || staffTitle);

        showIf('news', newsCount > 0 || newsTitle);

        // -------------------------
        // اطلاعات تماس
        // -------------------------

        const contact = data.contact || {};

        const addressShown = setText(
            'school-address',
            contact.address || ''
        );

        const phoneShown = setText(
            'school-phone',
            contact.phone || ''
        );

        const addressHeadingShown = setText(
            'address-heading',
            contact.addressHeading || ''
        );

        const phoneHeadingShown = setText(
            'phone-heading',
            contact.phoneHeading || ''
        );

        showIf(
            'address-wrapper',
            addressShown || addressHeadingShown
        );

        showIf(
            'phone-wrapper',
            phoneShown || phoneHeadingShown
        );

        const contactHeading = setText(
            'contact-heading',
            contact.heading || ''
        );

        const contactSubheading = setText(
            'contact-subheading',
            contact.subheading || ''
        );

        showIf(
            'contact',
            addressShown ||
            phoneShown ||
            contactHeading ||
            contactSubheading
        );

        // -------------------------
        // پابرگ سایت
        // -------------------------

        const footer = data.footer || {};

        const footerDescription = setText(
            'footer-description',
            footer.description || ''
        );

        const copyrightShown = setText(
            'copyright-text',
            footer.copyright || ''
        );

        const footerHasContent =
            hasSchoolName ||
            footerDescription ||
            copyrightShown;

        showIf('site-footer', footerHasContent);

        // -------------------------
        // منوی سایت
        // -------------------------

        const navigation = $('navigation');

        if (navigation) {
            navigation.replaceChildren();

            const menuItems = [
                ['home', 'خانه', $('home')],

                [
                    'about',
                    about.heading || 'درباره ما',
                    $('about')
                ],

                [
                    'majors',
                    data.majorsSection?.heading || 'رشته‌ها',
                    $('majors')
                ],

                [
                    'detectives',
                    data.detectivesSection?.heading || 'کارآگاه‌ها',
                    $('detectives')
                ],

                [
                    'staff',
                    data.staffSection?.heading || 'کارکنان',
                    $('staff')
                ],

                [
                    'news',
                    data.newsSection?.heading || 'اخبار',
                    $('news')
                ],

                [
                    'contact',
                    contact.heading || 'تماس با ما',
                    $('contact')
                ]
            ];

            menuItems.forEach(([id, label, section]) => {
                if (section && !section.hidden) {
                    addNavLink(navigation, id, label);
                }
            });
        }

        const hasNavigation =
            navigation &&
            navigation.children.length > 0;

        showIf(
            'site-header',
            hasSchoolName || hasNavigation
        );

        // -------------------------
        // لینک‌های پابرگ
        // -------------------------

        const footerLinks = $('footer-links');

        if (footerLinks && Array.isArray(footer.links)) {
            footerLinks.replaceChildren();

            footer.links.forEach((item) => {
                if (
                    !item ||
                    !hasText(item.label) ||
                    !hasText(item.url)
                ) {
                    return;
                }

                const url = safeUrl(item.url);

                if (!url) return;

                const link = document.createElement('a');

                link.href = url;
                link.textContent = item.label.trim();

                footerLinks.appendChild(link);
            });
        }
    };

    // -------------------------
    // منوی موبایل
    // -------------------------

    const setupMobileMenu = () => {
        const button = $('menu-toggle');
        const navigation = $('navigation');

        if (!button || !navigation) {
            return;
        }

        const updateMenuButton = () => {
            const mobile = window.matchMedia(
                '(max-width: 768px)'
            ).matches;

            button.hidden =
                !mobile ||
                navigation.children.length === 0;

            if (!mobile) {
                navigation.classList.remove('active');

                button.setAttribute(
                    'aria-expanded',
                    'false'
                );
            }
        };

        // باز و بسته کردن منو
        button.addEventListener('click', () => {
            const isOpen =
                navigation.classList.toggle('active');

            button.setAttribute(
                'aria-expanded',
                String(isOpen)
            );

            button.setAttribute(
                'aria-label',
                isOpen ? 'بستن منو' : 'باز کردن منو'
            );
        });

        // بستن منو پس از انتخاب یک لینک
        navigation.addEventListener('click', (event) => {
            if (event.target.closest('a')) {
                navigation.classList.remove('active');

                button.setAttribute(
                    'aria-expanded',
                    'false'
                );

                button.setAttribute(
                    'aria-label',
                    'باز کردن منو'
                );
            }
        });

        window.addEventListener(
            'resize',
            updateMenuButton
        );

        updateMenuButton();
    };

    // -------------------------
    // دریافت اطلاعات از سرور
    // -------------------------

    const loadPublicSite = async () => {
        try {
            const response = await fetch(SITE_ENDPOINT, {
                method: 'GET',

                headers: {
                    'Accept': 'application/json'
                },

                cache: 'no-store'
            });

            if (!response.ok) {
                throw new Error(
                    `خطای دریافت اطلاعات: ${response.status}`
                );
            }

            const data = await response.json();

            renderSite(data);

        } catch (error) {
            // اگر سرور آماده نباشد،
            // سایت خالی باقی می‌ماند.

            console.error(
                'دریافت اطلاعات سایت با مشکل روبه‌رو شد:',
                error
            );
        }

        setupMobileMenu();
    };

    // اجرای برنامه پس از بارگذاری HTML
    document.addEventListener(
        'DOMContentLoaded',
        loadPublicSite
    );

})();
