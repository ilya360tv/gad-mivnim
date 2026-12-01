/* ==========================================================================
   GAD MIVNIM — רב-לשוני (i18n.js)
   עברית = מילה-במילה מתוך מסמך המקור "אתר אינטרנט GAD MIVNIM 02-03-23.docx".
   רוסית/אנגלית = תרגום נאמן. הבחירה נשמרת ב-localStorage.
   ========================================================================== */

(function () {

  var NATIVE = { he: 'עברית', ru: 'Русский', en: 'English', fr: 'Français' };
  var DIR    = { he: 'rtl',   ru: 'ltr',     en: 'ltr',     fr: 'ltr' };

  var DOC_TITLE = {
    he: 'GAD MIVNIM | גד מבנים — בכל מקום במפה',
    ru: 'GAD MIVNIM — везде на карте',
    en: 'GAD MIVNIM — Everywhere on the Map',
    fr: 'GAD MIVNIM — Partout sur la carte'
  };

  var T = {
    /* ----- מסך פתיחה ----- */
    welcome_title: { he: 'ברוכים הבאים לאתר הבית שלנו', ru: 'Добро пожаловать на наш домашний сайт', en: 'Welcome to Our Home Site', fr: 'Bienvenue sur notre site maison' },
    welcome_slogan: { he: 'בכל מקום במפה', ru: 'везде на карте', en: 'Everywhere on the Map', fr: 'Partout sur la carte' },
    welcome_enter: { he: 'כניסה לאתר', ru: 'Вход на сайт', en: 'Enter Site', fr: 'Entrer sur le site' },

    /* ----- ניווט ----- */
    nav_home:     { he: 'דף הבית', ru: 'Главная', en: 'Home', fr: 'Accueil' },
    nav_about:    { he: 'אודות הקבוצה', ru: 'О группе', en: 'About the Group', fr: 'À propos du groupe' },
    nav_services: { he: 'השירותים שלנו', ru: 'Наши услуги', en: 'Our Services', fr: 'Nos services' },
    nav_projects: { he: 'הפרויקטים שלנו', ru: 'Наши проекты', en: 'Our Projects', fr: 'Nos projets' },
    nav_partners: { he: 'השותפים שלנו', ru: 'Наши партнёры', en: 'Our Partners', fr: 'Nos partenaires' },
    nav_teams:    { he: 'הצוותים שלנו', ru: 'Наши команды', en: 'Our Teams', fr: 'Nos équipes' },
    nav_gallery:  { he: 'גלריה בנייה ועיצובים', ru: 'Галерея — строительство и дизайн', en: 'Gallery — Building & Design', fr: 'Galerie — construction & design' },
    nav_gallery_short: { he: 'גלריה / השראות', ru: 'Галерея / Вдохновение', en: 'Gallery / Inspiration', fr: 'Galerie / Inspiration' },
    nav_tenders:  { he: 'מכרזים / מנויים', ru: 'Тендеры / Подписки', en: 'Tenders / Subscriptions', fr: "Appels d'offres / Abonnements" },
    nav_app:      { he: 'אפליקציה / מנויים', ru: 'Приложение / Подписки', en: 'App / Subscriptions', fr: 'Application / Abonnements' },    nav_info:     { he: 'מידע לאזרח ולבונה', ru: 'Инфо гражданам', en: 'Citizen & Builder Info', fr: 'Info citoyen' },
    nav_contact:  { he: 'שירות לקוחות', ru: 'Служба клиентов', en: 'Customer Service', fr: 'Service client' },
    nav_podcast:  { he: 'פודקאסט', ru: 'Подкаст', en: 'Podcast', fr: 'Podcast' },
    nav_in_progress:   { he: 'פרויקטים בביצוע', ru: 'Текущие проекты', en: 'Projects in Progress', fr: 'Projets en cours' },
    nav_careers:       { he: 'דרושים', ru: 'Вакансии', en: 'Careers', fr: 'Recrutement' },
    nav_menu:          { he: 'תפריט', ru: 'Меню', en: 'Menu', fr: 'Menu' },
    lang_opt_he: { he: 'עברית', en: 'Hebrew', ru: 'Иврит', fr: 'Hébreu' },
    lang_opt_en: { he: 'English', en: 'English', ru: 'Английский', fr: 'Anglais' },
    lang_opt_ru: { he: 'Русский', en: 'Russian', ru: 'Русский', fr: 'Russe' },
    lang_opt_fr: { he: 'Français', en: 'French', ru: 'Французский', fr: 'Français' },
    /* ----- פרויקטים בביצוע ----- */
    ip_lead:     { he: 'פרויקטים שנמצאים כעת בעבודה - מתעדכן באופן שוטף', ru: 'Проекты, над которыми мы работаем сейчас — обновляется регулярно', en: 'Projects currently under construction — updated regularly', fr: 'Projets actuellement en cours de réalisation — mis à jour régulièrement' },
    ip_status:   { he: 'בביצוע', ru: 'В работе', en: 'In Progress', fr: 'En cours' },
    ip_name:     { he: 'שם הפרויקט', ru: 'Название проекта', en: 'Project name', fr: 'Nom du projet' },
    ip_loc:      { he: 'מיקום', ru: 'Местоположение', en: 'Location', fr: 'Emplacement' },
    ip_progress: { he: 'התקדמות', ru: 'Ход работ', en: 'Progress', fr: 'Avancement' },
    ip_bar: { he: 'התקדמות הפרויקט', en: 'Project progress', ru: 'Ход проекта', fr: 'Avancement du projet' },

    /* ----- דרושים ----- */
    car_title:  { he: 'בואו לבנות איתנו', ru: 'Стройте вместе с нами', en: 'Come Build With Us', fr: 'Venez construire avec nous' },
    car_lead:   { he: 'אנחנו תמיד מחפשים אנשי מקצוע איכותיים להצטרף למשפחת GAD MIVNIM', ru: 'Мы всегда ищем качественных профессионалов в семью GAD MIVNIM', en: 'We are always looking for quality professionals to join the GAD MIVNIM family', fr: 'Nous recherchons toujours des professionnels de qualité pour rejoindre la famille GAD MIVNIM' },
    car_r1:     { he: 'מנהלי עבודה', ru: 'Прорабы', en: 'Site Managers', fr: 'Chefs de chantier' },
    car_r1s:    { he: 'אחראים על השטח, על לוח הזמנים ועל האיכות', ru: 'Отвечают за площадку, сроки и качество', en: 'In charge of the site, the schedule and the quality', fr: 'Responsables du chantier, du planning et de la qualité' },
    car_r2:     { he: 'קבלני משנה ובעלי מקצוע', ru: 'Субподрядчики и мастера', en: 'Subcontractors & Tradespeople', fr: 'Sous-traitants et artisans' },
    car_r2s:    { he: 'בעלי מקצוע מנוסים לעבודה משותפת לאורך זמן', ru: 'Опытные мастера для долгосрочного сотрудничества', en: 'Experienced professionals for long-term cooperation', fr: 'Des professionnels expérimentés pour une collaboration durable' },
    car_r3:     { he: 'מהנדסים ואדריכלים', ru: 'Инженеры и архитекторы', en: 'Engineers & Architects', fr: 'Ingénieurs et architectes' },
    car_r3s:    { he: 'תכנון והנדסה ברמה הגבוהה ביותר', ru: 'Проектирование и инженерия высочайшего уровня', en: 'Planning and engineering at the highest level', fr: 'Conception et ingénierie au plus haut niveau' },
    car_r4:     { he: 'אנשי משרד ושירות', ru: 'Офис и сервис', en: 'Office & Service Staff', fr: 'Personnel de bureau et de service' },
    car_r4s:    { he: 'שירות אישי וחם לכל לקוח', ru: 'Личный и тёплый сервис для каждого клиента', en: 'Personal, warm service for every client', fr: 'Un service personnel et chaleureux pour chaque client' },
    car_more:   { he: 'לפרטים', ru: 'Подробнее', en: 'Details', fr: 'Détails' },
    car_grp_company: { he: 'עובדי חברה', ru: 'Сотрудники компании', en: 'Company staff', fr: 'Personnel de l’entreprise' },
    car_grp_team: { he: 'הצטרפות לצוותי השטח', ru: 'В полевые бригады', en: 'Join the field teams', fr: 'Rejoindre les équipes de terrain' },
    car_grp_contractor: { he: 'הצטרפות למאגר והמכרזים', ru: 'В базу подрядчиков и тендеры', en: 'Join the pool & tenders', fr: 'Réseau et appels d’offres' },
    car_team: { he: 'צוות בית משותף', ru: 'Собственная бригада', en: 'In-house team', fr: 'Équipe maison' },
    car_team_s: { he: 'צוותי עבודה ובעלי מקצוע לשטח', ru: 'Рабочие бригады и мастера на объектах', en: 'Field crews and tradespeople', fr: 'Équipes et artisans de terrain' },
    car_team_intro: { he: 'צוותי עבודה ובעלי מקצוע לשטח מוזמנים להצטרף לצוותי הבית של GAD MIVNIM ולעבוד בפרויקטים של הקבוצה.', ru: 'Рабочие бригады и мастера приглашаются в собственные бригады GAD MIVNIM для работы на проектах группы.', en: 'Field crews and tradespeople are invited to join the GAD MIVNIM in-house teams and work on the group’s projects.', fr: 'Les équipes et artisans de terrain sont invités à rejoindre les équipes maison de GAD MIVNIM et à travailler sur les projets du groupe.' },
    car_contractor: { he: 'קבלן בית משותף', ru: 'Подрядчик компании', en: 'House contractor', fr: 'Entrepreneur partenaire' },
    car_contractor_s: { he: 'מאגר קבלני הבית והמכרזים של הקבוצה', ru: 'База подрядчиков и тендеры группы', en: 'The group’s contractor pool and tenders', fr: 'Le réseau d’entrepreneurs et les appels d’offres du groupe' },
    cj_note: { he: 'ההצטרפות מוגבלת ובאישור החברה בלבד. לאחר אישור ותשלום המנוי תקבלו קוד משתמש לכניסה למכרזים.', ru: 'Количество мест ограничено, вступление – только с одобрения компании. После одобрения и оплаты подписки вы получите код пользователя для входа в тендеры.', en: 'Membership is limited and subject to company approval. After approval and subscription payment you will receive a user code for the tenders area.', fr: 'L’adhésion est limitée et soumise à l’approbation de l’entreprise. Après approbation et paiement de l’abonnement, vous recevrez un code utilisateur pour accéder aux appels d’offres.' },
    car_f_years: { he: 'ניסיון בשנים', ru: 'Опыт (лет)', en: 'Years of experience', fr: 'Années d’expérience' },
    car_err_years: { he: 'יש למלא ניסיון בשנים', en: 'Please enter years of experience', ru: 'Укажите опыт в годах', fr: 'Veuillez indiquer les années d’expérience' },
    car_err_years_n: { he: 'יש להזין מספר שנים בין 0 ל-60', en: 'Enter a number of years between 0 and 60', ru: 'Введите число лет от 0 до 60', fr: 'Saisissez un nombre d’années entre 0 et 60' },
    car_f_area: { he: 'אזור עבודה', ru: 'Район работы', en: 'Work area', fr: 'Zone de travail' },
    car_f_area_ph: { he: 'לדוגמה: השרון, מרכז', ru: 'например: Шарон, Центр', en: 'e.g. Sharon, Center', fr: 'ex. : Sharon, Centre' },
    car_team_submit: { he: 'הגשת בקשה', ru: 'Отправить заявку', en: 'Submit request', fr: 'Envoyer la demande' },
    car_team_ok: { he: 'הבקשה התקבלה ותועבר לבדיקה. נחזור אליכם בהקדם.', ru: 'Заявка получена и будет рассмотрена. Мы скоро свяжемся с вами.', en: 'Your request was received and will be reviewed. We’ll get back to you soon.', fr: 'Votre demande a été reçue et sera examinée. Nous vous recontacterons bientôt.' },
    car_req:    { he: 'דרישות התפקיד', ru: 'Требования', en: 'Requirements', fr: 'Exigences du poste' },
    car_adv:    { he: 'יתרון', ru: 'Преимуществом будет', en: 'An advantage', fr: 'Un atout' },
    car_offer:  { he: 'מה אנחנו מציעים', ru: 'Что мы предлагаем', en: 'What we offer', fr: 'Ce que nous offrons' },
    car_apply:  { he: 'הגשת מועמדות', ru: 'Подать заявку', en: 'Apply for this role', fr: 'Postuler' },
    car_thanks: { he: 'תודה! קורות החיים התקבלו לתפקיד {role}. נחזור אליכם בהקדם.', ru: 'Спасибо! Ваше резюме на должность «{role}» получено. Мы скоро свяжемся с вами.', en: 'Thank you! Your CV for the {role} role has been received. We will get back to you soon.', fr: 'Merci ! Votre CV pour le poste « {role} » a bien été reçu. Nous vous recontacterons rapidement.' },
    car_cv:          { he: 'העלאת קורות חיים', ru: 'Загрузите резюме', en: 'Upload your CV', fr: 'Téléchargez votre CV' },
    car_cv_hint:     { he: 'גררו לכאן קובץ או לחצו לבחירה', ru: 'Перетащите файл сюда или нажмите, чтобы выбрать', en: 'Drag a file here or click to choose', fr: 'Glissez un fichier ici ou cliquez pour choisir' },
    car_cv_types:    { he: 'PDF או Word · עד 5MB', ru: 'PDF или Word · до 5 МБ', en: 'PDF or Word · up to 5MB', fr: 'PDF ou Word · 5 Mo max.' },
    car_cv_remove:   { he: 'הסרת הקובץ', ru: 'Удалить файл', en: 'Remove file', fr: 'Supprimer le fichier' },
    car_cv_err_type: { he: 'ניתן להעלות קבצי PDF או Word בלבד', ru: 'Можно загрузить только файлы PDF или Word', en: 'Only PDF or Word files can be uploaded', fr: 'Seuls les fichiers PDF ou Word sont acceptés' },
    car_cv_err_size: { he: 'הקובץ גדול מ-5MB', ru: 'Файл больше 5 МБ', en: 'The file is larger than 5MB', fr: 'Le fichier dépasse 5 Mo' },
    car_cv_req:      { he: 'יש לצרף קובץ קורות חיים', ru: 'Пожалуйста, приложите резюме', en: 'Please attach your CV', fr: 'Veuillez joindre votre CV' },
    car_sending:     { he: 'שולח…', ru: 'Отправка…', en: 'Sending…', fr: 'Envoi…' },
    car_fail:        { he: 'השליחה נכשלה, נסו שוב.', ru: 'Не удалось отправить, попробуйте ещё раз.', en: 'Sending failed, please try again.', fr: 'L’envoi a échoué, veuillez réessayer.' },
    car_f_name: { he: 'שם מלא', ru: 'Полное имя', en: 'Full name', fr: 'Nom complet' },
    car_f_field:{ he: 'תחום', ru: 'Направление', en: 'Field', fr: 'Domaine' },
    car_f_pick: { he: 'בחרו תחום', ru: 'Выберите направление', en: 'Choose a field', fr: 'Choisissez un domaine' },
    car_submit: { he: 'שליחה', ru: 'Отправить', en: 'Submit', fr: 'Envoyer' },

    // מכרזים / מנויים
    tn_title: { he: 'אזור קבלני הבית', ru: 'Зона подрядчиков GAD', en: 'Home Contractors Area', fr: 'Espace entrepreneurs partenaires' },
    tn_lead: { he: 'הכניסה לקבלני הבית של GAD MIVNIM בלבד – מנויים פעילים עם קוד משתמש', ru: 'Вход только для подрядчиков GAD MIVNIM – активных подписчиков с кодом пользователя', en: 'Access for GAD MIVNIM home contractors only – active members with a user code', fr: 'Accès réservé aux entrepreneurs partenaires de GAD MIVNIM – abonnés actifs avec un code utilisateur' },
    tn_f_field: { he: 'תחום מקצועי', ru: 'Профессиональная область', en: 'Professional field', fr: 'Domaine professionnel' },
    tn_o1:      { he: 'קבלן ראשי', ru: 'Генеральный подрядчик', en: 'Main contractor', fr: 'Entrepreneur principal' },
    tn_o2:      { he: 'קבלן משנה', ru: 'Субподрядчик', en: 'Subcontractor', fr: 'Sous-traitant' },
    tn_o3:      { he: 'ספק חומרים', ru: 'Поставщик материалов', en: 'Materials supplier', fr: 'Fournisseur de matériaux' },
    tn_o4:      { he: 'אדריכלות והנדסה', ru: 'Архитектура и инженерия', en: 'Architecture & engineering', fr: 'Architecture et ingénierie' },
    tn_o5:      { he: 'עיצוב פנים', ru: 'Дизайн интерьера', en: 'Interior design', fr: 'Design d\'intérieur' },
    tn_o6:      { he: 'מערכות (חשמל / אינסטלציה / מיזוג)', ru: 'Системы (электрика / сантехника / кондиционирование)', en: 'Systems (electrical / plumbing / HVAC)', fr: 'Systèmes (électricité / plomberie / climatisation)' },
    tn_o7:      { he: 'אחר', ru: 'Другое', en: 'Other', fr: 'Autre' },
    tn_submit:  { he: 'הרשמה לעדכונים', ru: 'Подписаться на обновления', en: 'Sign up for updates', fr: 'S\'inscrire aux mises à jour' },
    tn_success: { he: 'הבקשה התקבלה ותועבר לבדיקה. לאחר אישור ותשלום המנוי תקבלו קוד משתמש.', ru: 'Заявка получена и передана на проверку. После одобрения и оплаты подписки вы получите код пользователя.', en: 'Your request was received and will be reviewed. After approval and subscription payment you will receive a user code.', fr: 'Votre demande a été reçue et sera examinée. Après approbation et paiement de l’abonnement, vous recevrez un code utilisateur.' },
    /* ----- מכרזים: לשוניות, כניסת מנויים ורשימת מכרזים (הדגמה) ----- */
    tn_login_title: { he: 'כניסה לאזור קבלני הבית', ru: 'Вход в зону подрядчиков', en: 'Sign in to the contractors area', fr: 'Connexion à l\'espace entrepreneurs' },
    tn_login_user: { he: 'קוד משתמש', ru: 'Код пользователя', en: 'User code', fr: 'Code utilisateur' },
    tn_login_pass: { he: 'סיסמה', ru: 'Пароль', en: 'Password', fr: 'Mot de passe' },
    tn_need_code: { he: 'יש להזין קוד משתמש', en: 'Please enter your user code', ru: 'Введите код пользователя', fr: 'Veuillez saisir le code utilisateur' },
    tn_need_pass: { he: 'יש להזין סיסמה', en: 'Please enter your password', ru: 'Введите пароль', fr: 'Veuillez saisir le mot de passe' },
    tn_pass_len: { he: 'הסיסמה חייבת להכיל לפחות 8 תווים', en: 'The password must contain at least 8 characters', ru: 'Пароль должен содержать не менее 8 символов', fr: 'Le mot de passe doit contenir au moins 8 caractères' },
    tn_pass_match: { he: 'הסיסמאות אינן זהות', en: 'The passwords do not match', ru: 'Пароли не совпадают', fr: 'Les mots de passe ne correspondent pas' },
    tn_show_pass: { he: 'הצגת סיסמה', ru: 'Показать пароль', en: 'Show password', fr: 'Afficher le mot de passe' },
    tn_hide_pass: { he: 'הסתרת סיסמה', ru: 'Скрыть пароль', en: 'Hide password', fr: 'Masquer le mot de passe' },
    tn_forgot: { he: 'שכחתי סיסמה', ru: 'Забыли пароль?', en: 'Forgot password', fr: 'Mot de passe oublié' },
    tn_forgot_help: { he: 'אם לא קיבלתם מייל, פנו למשרד', ru: 'Если письмо не пришло, обратитесь в офис', en: 'If you did not get an email, contact the office', fr: 'Si vous n’avez pas reçu l’e-mail, contactez le bureau' },
    tn_forgot_send: { he: 'שלחו לי סיסמה חדשה למייל', ru: 'Пришлите новый пароль на почту', en: 'Email me a new password', fr: 'Envoyez-moi un nouveau mot de passe' },
    tn_forgot_sent: { he: 'אם הקוד קיים ויש לו מייל שמור, נשלחה אליו סיסמה זמנית', ru: 'Если код существует и для него сохранена почта, на неё отправлен временный пароль', en: 'If the code exists and has a saved email, a temporary password was sent to it', fr: 'Si le code existe et qu’un e-mail est enregistré, un mot de passe temporaire lui a été envoyé' },
    tn_forgot_office: { he: 'אם לא קיבלתם מייל, פנו למשרד', ru: 'Если письмо не пришло, обратитесь в офис', en: 'If you did not get an email, contact the office', fr: 'Si vous n’avez pas reçu l’e-mail, contactez le bureau' },
    tn_login_btn: { he: 'כניסה', ru: 'Войти', en: 'Sign in', fr: 'Se connecter' },
    tn_beta_note: { he: 'המערכת בהרצה', ru: 'Система работает в пробном режиме', en: 'The system is in a trial run', fr: 'Le système est en phase de rodage' },
    tn_np_title: { he: 'בחרו סיסמה חדשה', ru: 'Выберите новый пароль', en: 'Choose a new password', fr: 'Choisissez un nouveau mot de passe' },
    tn_np_hint: { he: 'זו כניסה ראשונה עם סיסמה זמנית. בחרו סיסמה אישית (לפחות 8 תווים).', ru: 'Это первый вход с временным паролем. Выберите личный пароль (не менее 8 символов).', en: 'This is your first sign-in with a temporary password. Choose a personal password (at least 8 characters).', fr: 'C’est votre première connexion avec un mot de passe temporaire. Choisissez un mot de passe personnel (8 caractères minimum).' },
    tn_np_new: { he: 'סיסמה חדשה', ru: 'Новый пароль', en: 'New password', fr: 'Nouveau mot de passe' },
    tn_np_again: { he: 'אימות הסיסמה', ru: 'Повторите пароль', en: 'Confirm password', fr: 'Confirmez le mot de passe' },
    tn_np_btn: { he: 'שמירה וכניסה', ru: 'Сохранить и войти', en: 'Save and sign in', fr: 'Enregistrer et se connecter' },
    tn_np_err: { he: 'הסיסמאות אינן תואמות או קצרות מ-8 תווים', ru: 'Пароли не совпадают или короче 8 символов', en: 'Passwords do not match or are shorter than 8 characters', fr: 'Les mots de passe ne correspondent pas ou font moins de 8 caractères' },
    tn_np_fail: { he: 'שמירת הסיסמה נכשלה, נסו סיסמה אחרת', ru: 'Не удалось сохранить пароль, попробуйте другой', en: 'Saving the password failed, please try another one', fr: 'L’enregistrement a échoué, essayez un autre mot de passe' },
    tn_load_fail: { he: 'טעינת המכרזים נכשלה, נסו לרענן', ru: 'Не удалось загрузить тендеры, обновите страницу', en: 'Loading tenders failed, please refresh', fr: 'Le chargement des appels d’offres a échoué, actualisez la page' },
    tn_apply_fail: { he: 'ההגשה נכשלה, נסו שוב', ru: 'Не удалось подать заявку, попробуйте ещё раз', en: 'Submitting failed, please try again', fr: 'L’envoi a échoué, veuillez réessayer' },
    cj_email: { he: 'אימייל', ru: 'Эл. почта', en: 'Email', fr: 'E-mail' },
    cj_email_err: { he: 'יש להזין כתובת אימייל תקינה', ru: 'Введите корректный адрес эл. почты', en: 'Please enter a valid email address', fr: 'Veuillez saisir une adresse e-mail valide' },
    cj_doc: { he: 'רישיון קבלן / מסמך תומך (לא חובה)', ru: 'Лицензия подрядчика / подтверждающий документ (необязательно)', en: 'Contractor license / supporting document (optional)', fr: 'Licence d’entrepreneur / document justificatif (facultatif)' },
    cj_doc_types: { he: 'PDF / JPG / PNG · עד 5MB', ru: 'PDF / JPG / PNG · до 5 МБ', en: 'PDF / JPG / PNG · up to 5MB', fr: 'PDF / JPG / PNG · 5 Mo max.' },
    cj_doc_err_type: { he: 'ניתן להעלות קבצי PDF, JPG או PNG בלבד', ru: 'Можно загрузить только PDF, JPG или PNG', en: 'Only PDF, JPG or PNG files can be uploaded', fr: 'Seuls les fichiers PDF, JPG ou PNG sont acceptés' },
    car_wait: { he: 'נא להמתין חצי דקה לפני שליחה נוספת', ru: 'Подождите полминуты перед повторной отправкой', en: 'Please wait half a minute before sending again', fr: 'Veuillez patienter 30 secondes avant un nouvel envoi' },
    tn_hello: { he: 'שלום, קבלן הבית', ru: 'Здравствуйте, подрядчик', en: 'Hello, house contractor', fr: 'Bonjour, entrepreneur' },
    tn_contractor_no: { he: 'קוד משתמש:', ru: 'Код пользователя:', en: 'User code:', fr: 'Code utilisateur :' },
    tn_logout: { he: 'יציאה', ru: 'Выйти', en: 'Sign out', fr: 'Se déconnecter' },
    tn_list_title: { he: 'רשימת מכרזים', ru: 'Список тендеров', en: 'Tenders list', fr: 'Liste des appels d\'offres' },
    tn_fld_build: { he: 'בנייה', ru: 'Строительство', en: 'Construction', fr: 'Construction' },
    tn_fld_additions: { he: 'תוספות בנייה', ru: 'Пристройки', en: 'Building additions', fr: 'Extensions' },
    tn_fld_renovation: { he: 'שיפוץ מבנים', ru: 'Ремонт зданий', en: 'Building renovation', fr: 'Rénovation de bâtiments' },
    tn_fld_plumbing: { he: 'אינסטלציה וביוב', ru: 'Сантехника и канализация', en: 'Plumbing & sewage', fr: 'Plomberie et assainissement' },
    tn_fld_tama: { he: 'תמ"א', ru: 'ТАМА 38', en: 'TAMA 38', fr: 'TAMA 38' },
    tn_fld_envelope: { he: 'עבודות מעטפת', ru: 'Работы по фасаду и кровле', en: 'Building envelope works', fr: 'Travaux d\'enveloppe' },
    tn_fld_allworks: { he: 'כל עבודות המבנה', ru: 'Все работы по зданию', en: 'All building works', fr: 'Tous travaux du bâtiment' },
    tn_fld_general: { he: 'קבלן כללי', ru: 'Генеральный подрядчик', en: 'General contractor', fr: 'Entrepreneur général' },
    tn_fld_electric: { he: 'חשמל ותקשורת', ru: 'Электрика и связь', en: 'Electrical & communications', fr: 'Électricité et communications' },
    tn_fld_sealing: { he: 'איטום ובידוד', ru: 'Гидроизоляция и утепление', en: 'Waterproofing & insulation', fr: 'Étanchéité et isolation' },
    tn_fld_drywall: { he: 'גבס ודקורציה', ru: 'Гипсокартон и декор', en: 'Drywall & decoration', fr: 'Plâtrerie et décoration' },
    tn_fld_paint: { he: 'צבע וציפויים', ru: 'Покраска и покрытия', en: 'Paint & coatings', fr: 'Peinture et revêtements' },
    tn_fld_heights: { he: 'עבודות גובה', ru: 'Высотные работы', en: 'Work at height', fr: 'Travaux en hauteur' },
    tn_fld_garden: { he: 'גינון ופיתוח', ru: 'Озеленение и благоустройство', en: 'Landscaping & development', fr: 'Aménagement paysager' },
    tn_fld_glazing: { he: 'אלומיניום וזגגות', ru: 'Алюминий и остекление', en: 'Aluminium & glazing', fr: 'Aluminium et vitrerie' },
    tn_fld_metal: { he: 'מסגרות ושערים', ru: 'Металлоконструкции и ворота', en: 'Metalwork & gates', fr: 'Serrurerie et portails' },
    tn_fld_tiling: { he: 'ריצוף וחיפויים', ru: 'Плитка и облицовка', en: 'Flooring & cladding', fr: 'Carrelage et revêtements' },
    tn_my_fields: { he: 'התחומים שלך:', ru: 'Ваши области:', en: 'Your fields:', fr: 'Vos domaines :' },
    tn_all_fields: { he: 'קבלן כללי – כל התחומים', ru: 'Генеральный подрядчик – все области', en: 'General contractor – all fields', fr: 'Entrepreneur général – tous les domaines' },
    fs_ph_multi: { he: 'בחרו עד 3 תחומים', ru: 'Выберите до 3 областей', en: 'Choose up to 3 fields', fr: 'Choisissez jusqu’à 3 domaines' },
    fs_general: { he: 'קבלן כללי (כל התחומים)', ru: 'Генеральный подрядчик (все области)', en: 'General contractor (all fields)', fr: 'Entrepreneur général (tous les domaines)' },
    fs_count: { he: 'נבחרו {n} מתוך {max}', ru: 'Выбрано {n} из {max}', en: '{n} of {max} selected', fr: '{n} sur {max} sélectionnés' },
    fs_max: { he: 'ניתן לבחור עד 3 תחומים', ru: 'Можно выбрать до 3 областей', en: 'You can choose up to 3 fields', fr: 'Vous pouvez choisir jusqu’à 3 domaines' },
    fs_done: { he: 'סיום', ru: 'Готово', en: 'Done', fr: 'Terminé' },
    fs_remove: { he: 'הסרת {x}', ru: 'Убрать {x}', en: 'Remove {x}', fr: 'Retirer {x}' },
    fs_err_single: { he: 'יש לבחור תחום', ru: 'Выберите область', en: 'Please choose a field', fr: 'Veuillez choisir un domaine' },
    tn_f_fields_hint: { he: 'עד 3 תחומים, או "קבלן כללי" (כל התחומים)', ru: 'До 3 областей или «Генеральный подрядчик» (все области)', en: 'Up to 3 fields, or "General contractor" (all fields)', fr: 'Jusqu’à 3 domaines, ou « Entrepreneur général » (tous les domaines)' },
    tn_f_fields_err: { he: 'יש לבחור לפחות תחום אחד', ru: 'Выберите хотя бы одну область', en: 'Please choose at least one field', fr: 'Veuillez choisir au moins un domaine' },
    tn_open_date: { he: 'מועד פתיחה:', ru: 'Открытие:', en: 'Opens:', fr: 'Ouverture :' },
    tn_deadline: { he: 'מועד אחרון להגשה:', ru: 'Срок подачи:', en: 'Submission deadline:', fr: 'Date limite de dépôt :' },
    tn_st_open: { he: 'פתוח', ru: 'Открыт', en: 'Open', fr: 'Ouvert' },
    tn_st_soon: { he: 'נסגר בקרוב', ru: 'Скоро закрывается', en: 'Closing soon', fr: 'Bientôt clos' },
    tn_apply: { he: 'הגשת מועמדות', ru: 'Подать заявку', en: 'Apply', fr: 'Postuler' },
    tn_join: { he: 'אני משתתף', ru: 'Я участвую', en: 'I am participating', fr: 'Je participe' },
    tn_joined: { he: 'נרשמת למכרז ✓', ru: 'Вы записаны на тендер ✓', en: 'You are registered ✓', fr: 'Vous êtes inscrit ✓' },
    tn_joined_toast: { he: 'נרשמת למכרז', ru: 'Вы записаны на тендер', en: 'You are registered for the tender', fr: 'Vous êtes inscrit à l\'appel d\'offres' },
    tn_cancel_ask: { he: 'לבטל את ההשתתפות במכרז?', ru: 'Отменить участие в тендере?', en: 'Cancel participation in this tender?', fr: 'Annuler la participation à cet appel d\'offres ?' },
    tn_empty: { he: 'אין מכרז פנוי כרגע בתחום זה', ru: 'Сейчас в этой области нет открытых тендеров', en: 'No open tender in this field right now', fr: 'Aucun appel d\'offres ouvert dans ce domaine pour le moment' },
    tn_perk1: { he: 'מכרזים לפי תחומים', ru: 'Тендеры по областям', en: 'Tenders by field', fr: 'Appels d’offres par domaine' },
    tn_perk2: { he: 'מועדי פתיחה והגשה', ru: 'Даты открытия и подачи', en: 'Opening and submission dates', fr: 'Dates d’ouverture et de dépôt' },
    tn_perk3: { he: 'הגשת מועמדות מהירה', ru: 'Быстрая подача заявки', en: 'Quick application', fr: 'Candidature rapide' },
    tn_applied: { he: 'הוגשה מועמדות ✓', ru: 'Заявка подана ✓', en: 'Applied ✓', fr: 'Candidature envoyée ✓' },
    tn_applied_toast: { he: 'המועמדות הוגשה', ru: 'Заявка подана', en: 'Application submitted', fr: 'Candidature envoyée' },
    tn_cancel: { he: 'ביטול', ru: 'Отмена', en: 'Cancel', fr: 'Annuler' },
    tn_apply_send: { he: 'שליחת מועמדות', ru: 'Отправить заявку', en: 'Submit application', fr: 'Envoyer la candidature' },
    tn_apply_note: { he: 'הערה (לא חובה)', ru: 'Комментарий (необязательно)', en: 'Note (optional)', fr: 'Remarque (facultatif)' },
    tn_login_error: { he: 'קוד משתמש או סיסמה שגויים, או שהמנוי אינו פעיל', ru: 'Неверный код пользователя или пароль, либо подписка неактивна', en: 'Wrong user code or password, or the subscription is not active', fr: 'Code utilisateur ou mot de passe incorrect, ou abonnement inactif' },
    cj_login_link: { he: 'כבר מנויים? לכניסה ←', ru: 'Уже подписаны? Войти →', en: 'Already a member? Sign in →', fr: 'Déjà abonné ? Se connecter →' },
    cj_after: { he: 'לאחר אישור הבקשה תקבלו מספר קבלן וסיסמה לכניסה לאזור המכרזים', ru: 'После одобрения заявки вы получите номер подрядчика и пароль для входа в зону тендеров', en: 'Once approved, you will receive a contractor number and password to access the tenders area', fr: 'Après approbation, vous recevrez un numéro d\'entrepreneur et un mot de passe pour accéder à l\'espace des appels d\'offres' },
    cj_submit: { he: 'הגשת בקשת הצטרפות', ru: 'Подать заявку на вступление', en: 'Submit join request', fr: 'Envoyer la demande d\'adhésion' },
    cj_text: { he: 'קבלנים, חברות ובעלי מקצוע מוסמכים מוזמנים להצטרף למאגר קבלני הבית של GAD MIVNIM. ההצטרפות מוגבלת ובאישור החברה בלבד.', ru: 'Подрядчики, компании и сертифицированные специалисты приглашаются в базу подрядчиков GAD MIVNIM. Количество мест ограничено, вступление – только с одобрения компании.', en: 'Contractors, companies and certified professionals are invited to join the GAD MIVNIM home contractors pool. Membership is limited and subject to company approval.', fr: 'Entrepreneurs, entreprises et professionnels certifiés sont invités à rejoindre le réseau d\'entrepreneurs partenaires de GAD MIVNIM. L\'adhésion est limitée et soumise à l\'approbation de l\'entreprise.' },
    cj_title: { he: 'הצטרפות כקבלן בית', ru: 'Стать подрядчиком GAD', en: 'Join as a Home Contractor', fr: 'Devenir entrepreneur partenaire' },
    tn_join_link: { he: 'להצטרפות ←', ru: 'Подать заявку →', en: 'Join →', fr: 'Adhérer →' },
    tn_members_only: { he: 'הכניסה לקבלני בית מנויים בלבד. קבלן שאינו מנוי – ניתן להגיש בקשת הצטרפות בעמוד הדרושים.', ru: 'Вход только для подрядчиков с подпиской. Если у вас нет подписки – подайте заявку в разделе «Вакансии».', en: 'Sign-in is for subscribed home contractors only. Not a member yet? Submit a join request in the Careers section.', fr: 'Connexion réservée aux entrepreneurs abonnés. Pas encore abonné ? Déposez une demande dans la rubrique Recrutement.' },
    tn_active: { he: 'מנוי פעיל', ru: 'Активная подписка', en: 'Active member', fr: 'Abonnement actif' },

    // אפליקציה / מנויים — מסלולי שירות ואחזקה
    ap_title:   { he: 'מנויי שירות ואחזקה', ru: 'Абонементы на сервис и обслуживание', en: 'Service & maintenance plans', fr: 'Abonnements service et entretien' },
    ap_lead:    { he: 'שקט נפשי גם אחרי המסירה — בחרו את מסלול השירות המתאים לכם', ru: 'Спокойствие и после сдачи объекта — выберите подходящий вам тариф обслуживания', en: 'Peace of mind after handover too — choose the service plan that suits you', fr: 'La tranquillité d\'esprit même après la livraison — choisissez la formule qui vous convient' },
    ap_price:   { he: 'המחיר יותאם לנכס', ru: 'Цена подбирается под объект', en: 'Price tailored to your property', fr: 'Prix adapté à votre bien' },
    ap_btn:     { he: 'לפרטים', ru: 'Подробнее', en: 'Details', fr: 'En savoir plus' },
    ap_p1:      { he: 'בסיסי', ru: 'Базовый', en: 'Basic', fr: 'Essentiel' },
    ap_p1_l1:   { he: 'בדק בית שנתי', ru: 'Ежегодная проверка дома', en: 'Annual home inspection', fr: 'Inspection annuelle du logement' },
    ap_p1_l2:   { he: 'מוקד שירות בשעות העבודה', ru: 'Сервисный центр в рабочие часы', en: 'Service center during business hours', fr: 'Centre de service aux heures ouvrables' },
    ap_p1_l3:   { he: 'טיפול בתקלות דחופות', ru: 'Устранение срочных неисправностей', en: 'Urgent fault handling', fr: 'Traitement des pannes urgentes' },
    ap_p2:      { he: 'מורחב', ru: 'Расширенный', en: 'Extended', fr: 'Étendu' },
    ap_p2_l1:   { he: 'שתי ביקורות בשנה', ru: 'Две проверки в год', en: 'Two inspections a year', fr: 'Deux inspections par an' },
    ap_p2_l2:   { he: 'מוקד שירות מורחב', ru: 'Расширенный сервисный центр', en: 'Extended service center', fr: 'Centre de service étendu' },
    ap_p2_l3:   { he: 'אחזקה שוטפת של מערכות', ru: 'Текущее обслуживание систем', en: 'Ongoing systems maintenance', fr: 'Entretien courant des systèmes' },
    ap_p2_l4:   { he: 'עדיפות בטיפול', ru: 'Приоритетное обслуживание', en: 'Priority handling', fr: 'Traitement prioritaire' },
    ap_p3:      { he: 'פרימיום', ru: 'Премиум', en: 'Premium', fr: 'Premium' },
    ap_p3_l1:   { he: 'ביקורות רבעוניות', ru: 'Ежеквартальные проверки', en: 'Quarterly inspections', fr: 'Inspections trimestrielles' },
    ap_p3_l2:   { he: 'מוקד שירות 24/7', ru: 'Сервисный центр 24/7', en: '24/7 service center', fr: 'Centre de service 24h/24, 7j/7' },
    ap_p3_l3:   { he: 'אחזקה מלאה למבני מגורים ומסחר', ru: 'Полное обслуживание жилых и коммерческих зданий', en: 'Full maintenance for residential & commercial buildings', fr: 'Entretien complet des immeubles résidentiels et commerciaux' },
    ap_p3_l4:   { he: 'מנהל לקוח אישי', ru: 'Персональный менеджер', en: 'Personal account manager', fr: 'Gestionnaire de compte dédié' },

    hero_soon:    { he: 'בקרוב', ru: 'Скоро', en: 'Coming Soon', fr: 'Bientôt' },

    /* ----- Hero ----- */
    hero_title:    { he: '<img class="hero-title__logo" src="images/gad_mivnim_logo.svg" alt="GAD MIVNIM גד מבנים" width="256" height="256" decoding="async"> בכל מקום במפה', ru: '<img class="hero-title__logo" src="images/gad_mivnim_logo.svg" alt="GAD MIVNIM" width="256" height="256" decoding="async"> везде на карте', en: '<img class="hero-title__logo" src="images/gad_mivnim_logo.svg" alt="GAD MIVNIM" width="256" height="256" decoding="async"> Everywhere on the Map', fr: '<img class="hero-title__logo" src="images/gad_mivnim_logo.svg" alt="GAD MIVNIM" width="256" height="256" decoding="async"> Partout sur la carte' },
    hero_subtitle: { he: 'משנים את הדרך לבנייה נכונה !', ru: 'Меняем подход к правильному строительству!', en: 'Changing the way to build right!', fr: 'Nous changeons la voie vers une construction juste !' },
    hero_showroom: { he: 'לרשותכם אולם תצוגה לתצוגות בנייה ועיצובים', ru: 'К вашим услугам шоурум строительства и дизайна', en: 'A construction & design showroom at your service', fr: 'Un showroom de construction et de design à votre disposition' },
    hero_location: { he: 'הרצליה ישראל | HERZLIYA ISRAEL', ru: 'Герцлия, Израиль', en: 'Herzliya, Israel', fr: 'Herzliya, Israël' },
    hero_podcast:  { he: 'פודקאסט | אנשים משתפים', ru: 'Подкаст | Люди делятся', en: 'Podcast | People Share', fr: 'Podcast | Les gens partagent' },

    /* ----- אודות הקבוצה ----- */
    about_eyebrow: { he: 'אודות הקבוצה', ru: 'О группе', en: 'About the Group', fr: 'À propos du groupe' },
    about_title: { he: 'מדוע נולד הרעיון לאחד את הבנייה והעיצובים לבית אחד ולקבוצה אחת שמנצחת על הכל!', ru: 'Почему родилась идея объединить строительство и дизайн в одном доме и в одной группе, которая ведёт всё!', en: 'Why the idea was born to unite construction and design under one roof, in one group that leads it all!', fr: 'Pourquoi l\'idée est née d\'unir construction et design sous un même toit, dans un seul groupe qui mène le tout !' },
    ab2_p1: { he: '<bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> היא קבוצת בנייה ועיצובים מבית <b class="w-b">"<span class="bh-sp">BENHAR GROUP</span> - יזמות והשקעות"</b> המשמשת כחברת בת ליזמות ביצוע ניהול פיקוח ותאום פרויקטים בבניה. <bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> מלווה בעלי בתים, ועדי בתים, מוסדות ציבוריים ויזמים מהרעיון הראשוני ועד מסירת המפתח. משהו שהתחיל כחזון פשוט הפך לשיטת עבודה ומהפכה בענף הבניה. כל מה שבית צריך תחת קורת גג אחת.', ru: '<bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> — строительная и дизайнерская группа в составе «<span class="bh-sp">BENHAR GROUP</span> — предпринимательство и инвестиции», дочерняя компания по девелопменту, реализации, управлению, надзору и координации строительных проектов. <bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> сопровождает владельцев домов, домовые комитеты, государственные учреждения и застройщиков от первоначальной идеи до передачи ключей. То, что начиналось как простое видение, стало методом работы и революцией в строительной отрасли. Всё, что нужно дому, — под одной крышей.', en: '<bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> is a construction and design group from "<span class="bh-sp">BENHAR GROUP</span> – Entrepreneurship and Investments", serving as a subsidiary for development, execution, management, supervision and coordination of construction projects. <bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> accompanies homeowners, building committees, public institutions and developers from the initial idea to the handover of the keys. What began as a simple vision became a working method and a revolution in the construction industry. Everything a home needs, under one roof.', fr: '<bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> est un groupe de construction et de design du « <span class="bh-sp">BENHAR GROUP</span> – Entrepreneuriat et investissements », qui fait office de filiale pour la promotion, la réalisation, la gestion, la supervision et la coordination de projets de construction. <bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> accompagne propriétaires, comités d\'immeubles, institutions publiques et promoteurs de l\'idée initiale jusqu\'à la remise des clés. Ce qui a commencé comme une vision simple est devenu une méthode de travail et une révolution dans le secteur de la construction. Tout ce dont une maison a besoin, sous un même toit.' },
    ab2_p2: { he: 'מייסד הקבוצה והשותפים למלאכה מביאים איתם ניסיון רב שנים מאז <span class="yr-sp">1995</span> ועד היום שנבנה מתוך עשייה אמיתית בשטח, הכישורים והיכולות אשר אותם צברו. מתוך הניסיון הזה נולד חזון אחד לאחד את שירותי הבנייה והעיצובים תחת קורת גג אחת שמלווה את כל שלבי הפרויקט משלב הרעיון, דרך התכנון ההנדסי הבנייה ועד לשלב המפתח.', ru: 'Основатель группы и его партнёры по ремеслу привносят многолетний опыт — с <span class="yr-sp">1995</span> года и по сегодняшний день, — накопленный в реальной работе на объектах, а также приобретённые навыки и возможности. Из этого опыта родилось единое видение: объединить услуги по строительству и дизайну под одной крышей, которая сопровождает все этапы проекта — от идеи через инженерное проектирование и строительство до передачи ключей.', en: 'The founder of the group and his partners in the craft bring many years of experience, since <span class="yr-sp">1995</span> to this day, built from real work in the field, together with the skills and abilities they have gained. From this experience was born a single vision: to unite construction and design services under one roof that accompanies every stage of the project, from the initial idea, through engineering design and construction, to the handover of the keys.', fr: 'Le fondateur du groupe et ses partenaires apportent de nombreuses années d\'expérience, depuis <span class="yr-sp">1995</span> jusqu\'à aujourd\'hui, bâtie sur un véritable travail de terrain, ainsi que les compétences et les capacités qu\'ils ont acquises. De cette expérience est née une vision unique : réunir les services de construction et de design sous un même toit, qui accompagne toutes les étapes du projet, de l\'idée à la conception technique, puis à la construction jusqu\'à la remise des clés.' },
    ab2_p3: { he: 'כך נולד הרעיון לאחד את הבנייה והעיצובים לבית אחד, שנותן מענה מלא לכל פרויקט.', ru: 'Так родилась идея объединить строительство и дизайн в одном доме, который даёт полный ответ для каждого проекта.', en: 'This is how the idea was born to unite construction and design in one house, giving a complete answer to every project.', fr: 'C\'est ainsi qu\'est née l\'idée d\'unir construction et design dans une seule maison, qui apporte une réponse complète à chaque projet.' },
    ab2_h1: { he: 'הערכים שלנו', ru: 'Наши ценности', en: 'Our values', fr: 'Nos valeurs' },
    ab2_p4: { he: 'את ערכי היסוד, האיכות, המקצועיות והיחס המשפחתי והאישי, בחרנו כאבני היסוד של הקבוצה.', ru: 'Основные ценности — качество, профессионализм, семейное и личное отношение — мы выбрали краеугольными камнями группы.', en: 'We chose our core values — quality, professionalism, and a family and personal approach — as the cornerstones of the group.', fr: 'Nous avons choisi nos valeurs fondamentales — la qualité, le professionnalisme et une approche familiale et personnelle — comme pierres angulaires du groupe.' },
    ab2_p5: { he: 'בחירתנו היא שותפות מלאה לקבלת תוצאות שלא פחות ממצוינות.', ru: 'Наш выбор — полное партнёрство ради результатов не ниже отличных.', en: 'Our choice is full partnership, to achieve results that are nothing less than excellent.', fr: 'Notre choix est un partenariat total, pour obtenir des résultats tout simplement excellents.' },
    ab2_h2: { he: 'השירותים שלנו | חטיבות הקובצה', ru: 'Наши услуги | Подразделения группы', en: 'Our services | The group\'s divisions', fr: 'Nos services | Les divisions du groupe' },
    ab2_p6: { he: '<bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> מחלקת את שלבי הפרויקט בין חטיבות הקבוצה בהתאם לתחומי ההתמחות של כל חטיבה, במטרה להעניק לכל לקוח מענה מקצועי, יעיל ומדויק.', ru: '<bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> распределяет этапы проекта между подразделениями группы в соответствии со специализацией каждого из них, чтобы предоставить каждому клиенту профессиональное, эффективное и точное решение.', en: '<bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> divides the project stages among the group\'s divisions according to each division\'s areas of expertise, in order to give every client a professional, efficient and precise response.', fr: '<bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> répartit les étapes du projet entre les divisions du groupe selon les domaines de spécialité de chacune, afin d\'offrir à chaque client une réponse professionnelle, efficace et précise.' },
    ab2_p7: { he: 'חלוקת העבודה מאפשרת ביצוע, ניהול, פיקוח ותיאום מיטביים לאורך כל שלבי הפרויקט, תוך התאמה מלאה לצורכי הלקוח, לאופי הפרויקט ולדרישותיו הייחודיות.', ru: 'Такое разделение работы обеспечивает оптимальное выполнение, управление, надзор и координацию на всех этапах проекта с полным учётом потребностей клиента, характера проекта и его особых требований.', en: 'This division of work allows optimal execution, management, supervision and coordination throughout all stages of the project, fully adapted to the client\'s needs, the nature of the project and its unique requirements.', fr: 'Cette répartition du travail permet une exécution, une gestion, une supervision et une coordination optimales à toutes les étapes du projet, en pleine adéquation avec les besoins du client, la nature du projet et ses exigences spécifiques.' },
    ab2_p8: { he: 'אנו משלבים את היכולות וההתמחויות של חטיבות הקבוצה ליצירת מעטפת מקצועית ומקיפה, המלווה את הפרויקט משלב התכנון ועד לביצוע.', ru: 'Мы объединяем возможности и специализации подразделений группы, создавая профессиональную и всеобъемлющую основу, которая сопровождает проект от планирования до реализации.', en: 'We combine the capabilities and specializations of the group\'s divisions to create a professional and comprehensive envelope that accompanies the project from planning through to execution.', fr: 'Nous combinons les capacités et les spécialisations des divisions du groupe pour créer un cadre professionnel et global, qui accompagne le projet de la planification jusqu\'à la réalisation.' },
    ab2_p9: { he: 'באמצעות חלוקת אחריות מדויקת, ניהול מקצועי, פיקוח ותיאום בין כלל הגורמים, אנו מבטיחים תהליך עבודה מסודר, יעיל ומותאם לאופי הפרויקט ולצורכי הלקוח', ru: 'Благодаря чёткому распределению ответственности, профессиональному управлению, надзору и координации между всеми сторонами мы обеспечиваем упорядоченный, эффективный рабочий процесс, адаптированный к характеру проекта и потребностям клиента.', en: 'Through a precise division of responsibility, professional management, supervision and coordination between all parties, we ensure an orderly, efficient work process adapted to the nature of the project and the client\'s needs.', fr: 'Grâce à une répartition précise des responsabilités, une gestion professionnelle, une supervision et une coordination entre toutes les parties, nous garantissons un processus de travail ordonné, efficace et adapté à la nature du projet et aux besoins du client.' },
    ab2_p10: { he: 'בכל פרויקט, לכל שלב יש את המומחיות שלו.', ru: 'В каждом проекте у каждого этапа есть своя экспертиза.', en: 'In every project, each stage has its own expertise.', fr: 'Dans chaque projet, chaque étape a son expertise.' },
    ab2_p11: { he: 'הלקוח נהנה ממומחיות ייעודית בכל שלב, לצד ניהול מתואם ואחריות כוללת לאורך הפרויקט.', ru: 'Клиент получает специализированную экспертизу на каждом этапе, а также скоординированное управление и общую ответственность на протяжении всего проекта.', en: 'The client enjoys dedicated expertise at every stage, alongside coordinated management and overall responsibility throughout the project.', fr: 'Le client bénéficie d\'une expertise dédiée à chaque étape, ainsi que d\'une gestion coordonnée et d\'une responsabilité globale tout au long du projet.' },
    ab2_h3: { he: 'אנשי מקצוע מהשורה הראשונה', ru: 'Профессионалы высшего уровня', en: 'First-rate professionals', fr: 'Des professionnels de premier plan' },
    ab2_p12: { he: 'לרשות הקבוצה עומדים בעלי מקצוע וקבלנים משותפים מהשורה הראשונה ובעלי הסמכה כל אחד בתחמו אשר נבחרים בקפידה רבה וללא פשרות על שירות מסור, מקצועי אדיב ומשפחתי לכל לקוח.', ru: 'В распоряжении группы — первоклассные специалисты и партнёры-подрядчики, каждый с аттестацией в своей области, тщательно отобранные без компромиссов, для преданного, профессионального, вежливого и семейного обслуживания каждого клиента.', en: 'The group has at its disposal first-rate professionals and partner contractors, each certified in their own field, carefully chosen without compromise, for devoted, professional, courteous and family-style service to every client.', fr: 'Le groupe dispose de professionnels et d\'entrepreneurs partenaires de premier plan, chacun certifié dans son domaine, soigneusement sélectionnés et sans compromis, pour un service dévoué, professionnel, courtois et familial à chaque client.' },
    ab2_p13: { he: 'כחברה וכקבוצה אנחנו תמיד לומדים ומיישמים תהליכים בענף הבנייה והעיצובים בארץ ובעולם', ru: 'Как компания и как группа мы постоянно учимся и внедряем процессы строительной и дизайнерской отрасли в Израиле и в мире.', en: 'As a company and as a group, we are always learning and implementing processes in the construction and design industry in Israel and around the world.', fr: 'En tant qu\'entreprise et en tant que groupe, nous apprenons et mettons toujours en œuvre des processus du secteur de la construction et du design, en Israël et dans le monde.' },
    ab2_h4: { he: 'השותפים שלנו', ru: 'Наши партнёры', en: 'Our partners', fr: 'Nos partenaires' },
    ab2_p14: { he: '<bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> משתפת פעולה ושותפה עם חברות, ספקים ומותגים מהמובילים בישראל ובעולם במטרה להעניק ללקוחותיה מגוון רחב של פתרונות איכותיים ומתקדמים בתחומי הבנייה והעיצובים.', ru: '<bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> сотрудничает и состоит в партнёрстве с ведущими компаниями, поставщиками и брендами Израиля и мира, чтобы предложить своим клиентам широкий спектр качественных и современных решений в области строительства и дизайна.', en: '<bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> cooperates and partners with companies, suppliers and brands among the leading in Israel and worldwide, in order to offer its clients a wide range of high-quality, advanced solutions in construction and design.', fr: '<bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> collabore et s\'associe avec des entreprises, fournisseurs et marques parmi les leaders en Israël et dans le monde, afin d\'offrir à ses clients un large éventail de solutions de qualité et avancées dans les domaines de la construction et du design.' },
    ab2_p15: { he: 'שיתופי פעולה אלו מאפשרים לנו להציג בפני לקוחותינו מבחר חומרים, מוצרים ופתרונות עיצוב מהשורה הראשונה, תוך הקפדה על איכות, חדשנות והתאמה מדויקת לצורכי הלקוח, לחזונו ולאופי הפרויקט.', ru: 'Это сотрудничество позволяет нам предлагать клиентам выбор первоклассных материалов, изделий и дизайнерских решений с акцентом на качество, инновации и точное соответствие потребностям клиента, его видению и характеру проекта.', en: 'These collaborations allow us to present to our clients a selection of first-rate materials, products and design solutions, with an emphasis on quality, innovation and precise adaptation to the client\'s needs, vision and the nature of the project.', fr: 'Ces collaborations nous permettent de présenter à nos clients une sélection de matériaux, de produits et de solutions de design de premier plan, dans le respect de la qualité, de l\'innovation et d\'une adaptation précise aux besoins du client, à sa vision et à la nature du projet.' },
    ab2_p16: { he: 'הלקוח לא מקבל רק שירותי בנייה ועיצובים, אלא נהנה גם מהידע, מהמוצרים ומהפתרונות של רשת שותפים מקצועית, המאפשרת בחירה רחבה יותר ותוצאה איכותית ומותאמת אישית.', ru: 'Клиент получает не только услуги по строительству и дизайну, но и знания, продукцию и решения профессиональной сети партнёров, что обеспечивает более широкий выбор и качественный, индивидуально подобранный результат.', en: 'The client receives not only construction and design services, but also enjoys the knowledge, products and solutions of a professional network of partners, enabling a wider choice and a high-quality, personally tailored result.', fr: 'Le client ne reçoit pas seulement des services de construction et de design, il bénéficie aussi du savoir-faire, des produits et des solutions d\'un réseau de partenaires professionnels, qui permet un choix plus large et un résultat de qualité, personnalisé.' },
    ab2_h5: { he: 'אולם תצוגה - הכל במקום אחד ! (בקרוב ...)', ru: 'Шоурум - всё в одном месте! (скоро ...)', en: 'Showroom - everything in one place! (coming soon ...)', fr: 'Showroom - tout en un seul endroit ! (bientôt ...)' },
    ab2_p17: { he: 'לרשות לקוחות <bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> עומד אולם תצוגה לתצוגות בנייה ועיצובים הנותן את כל השירותים הרלוונטיים והשלבים אותם אתם הלקוחות צריכים. באולם התצוגה אתם תקבלו יחס אישי ומשפחתי, עמדת אירוח ותהנו מחוויית תצוגות וחידושים בענף הבנייה והעיצובים וממיטב המותגים המבולים בישראל ובעולם. תפגשו את מיטב בעלי המקצוע הנותן לכם הלקוחות את היוחלט להחליט מה הכי טוב עבורכם. שכך אין צורך להתרוצץ בין בעלי מקצוע, קבלנים, נותני שירותים וספקים שונים.', ru: 'В распоряжении клиентов <bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> — шоурум для демонстрации строительных и дизайнерских решений, предоставляющий все необходимые услуги и этапы, которые нужны вам, клиентам. В шоуруме вас ждут личное, семейное отношение, зона гостеприимства и возможность познакомиться с новинками строительной и дизайнерской отрасли и лучшими брендами Израиля и мира. Вы встретитесь с лучшими специалистами, которые дают вам, клиентам, возможность решить, что лучше всего для вас. Так не нужно бегать между разными специалистами, подрядчиками, поставщиками услуг и поставщиками.', en: '<bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> clients have at their disposal a showroom for construction and design displays, providing all the relevant services and stages that you, the clients, need. In the showroom you will receive personal, family-style attention and a hospitality station, and enjoy an experience of displays and innovations in the construction and design industry from the best brands in Israel and worldwide. You will meet the best professionals, who give you, the clients, the ability to decide what is best for you. This way there is no need to run between different professionals, contractors, service providers and suppliers.', fr: 'Les clients de <bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> disposent d\'un showroom pour des expositions de construction et de design, offrant tous les services pertinents et toutes les étapes dont vous, les clients, avez besoin. Dans le showroom, vous bénéficierez d\'une attention personnelle et familiale, d\'un espace d\'accueil, et profiterez d\'une expérience d\'expositions et de nouveautés du secteur de la construction et du design, avec les meilleures marques d\'Israël et du monde. Vous rencontrerez les meilleurs professionnels, qui vous donnent, à vous les clients, la possibilité de décider ce qui est le mieux pour vous. Ainsi, plus besoin de courir entre différents professionnels, entrepreneurs, prestataires de services et fournisseurs.' },
    ab2_p18: { he: 'באולם התצוגה אתם תוכלו לבחור את המוצרים הנלווים והנדרשים לפרויקט שלכם.', ru: 'В шоуруме вы сможете выбрать сопутствующие изделия, необходимые для вашего проекта.', en: 'In the showroom you will be able to choose the accompanying products required for your project.', fr: 'Dans le showroom, vous pourrez choisir les produits complémentaires nécessaires à votre projet.' },
    ab2_h6: { he: 'שקט נפשי לאורך כל הדרך', ru: 'Спокойствие на всём пути', en: 'Peace of mind all the way', fr: 'La tranquillité d\'esprit tout au long du parcours' },
    ab2_p19: { he: 'מחלקה משפטית שמלווה כל פרויקט ודואגת להסכמים ברורים ולהגנה על הלקוח.', ru: 'Юридический отдел, который сопровождает каждый проект и обеспечивает чёткие договоры и защиту клиента.', en: 'A legal department that accompanies every project and ensures clear agreements and protection of the client.', fr: 'Un service juridique qui accompagne chaque projet et veille à des accords clairs et à la protection du client.' },
    ab2_s1: { he: 'כשהכול מתוכנן מראש, הדרך לתוצאה ברורה יותר.', ru: 'Когда всё спланировано заранее, путь к результату яснее.', en: 'When everything is planned in advance, the way to the result is clearer.', fr: 'Quand tout est planifié à l\'avance, le chemin vers le résultat est plus clair.' },
    ab2_p20: { he: '<bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> מקפידה על הכנת סט תוכניות עבודה מקיף ומדויק, הכולל מפרטיים טכניים ולוחות זמנים מוגדרים, תוך הקפדה על תאום בין כלל הגרומים המעורבים, במטרה להבטיח תהליך עבודה מסודר, יעיל ומבוקר משלב התכנון ועד להשלמת הפרויקט.', ru: '<bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> тщательно готовит полный и точный комплект рабочих чертежей, включающий технические спецификации и чёткие графики, с обязательной координацией между всеми участниками, чтобы обеспечить упорядоченный, эффективный и контролируемый рабочий процесс от планирования до завершения проекта.', en: '<bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> is meticulous in preparing a comprehensive and precise set of working plans, including technical specifications and defined schedules, with careful coordination between all parties involved, in order to ensure an orderly, efficient and controlled work process from planning through to project completion.', fr: '<bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> veille à préparer un jeu complet et précis de plans de travail, comprenant des spécifications techniques et des calendriers définis, avec une coordination rigoureuse entre toutes les parties impliquées, afin de garantir un processus de travail ordonné, efficace et maîtrisé, de la planification jusqu\'à l\'achèvement du projet.' },
    ab2_p21: { he: 'מערכות ניהול מתקדמות לביצוע ניהול פיקוח ותאום בין הלקוח ולאנשי הקשר המלווים את הפרויקט מתחילתו ועד סופו. אנשי הניהול, בעלי המקצוע וקבלני הביצוע, הספקים, וכל שאר השירותים להשלמת הפרויקט שלכם.', ru: 'Современные системы управления для реализации, управления, надзора и координации между клиентом и контактными лицами, сопровождающими проект от начала до конца: руководство, специалисты и подрядчики, поставщики и все остальные услуги, необходимые для завершения вашего проекта.', en: 'Advanced management systems for execution, management, supervision and coordination between the client and the contacts who accompany the project from start to finish: the management team, professionals and execution contractors, suppliers, and all other services needed to complete your project.', fr: 'Des systèmes de gestion avancés pour l\'exécution, la gestion, la supervision et la coordination entre le client et les interlocuteurs qui accompagnent le projet du début à la fin : l\'équipe de direction, les professionnels et entrepreneurs d\'exécution, les fournisseurs, et tous les autres services nécessaires à l\'achèvement de votre projet.' },
    ab2_s2: { he: 'שקיפות מלאה, ביטחון ושליטה בכל שלב בפרויקט.', ru: 'Полная прозрачность, безопасность и контроль на каждом этапе проекта.', en: 'Full transparency, security and control at every stage of the project.', fr: 'Transparence totale, sécurité et contrôle à chaque étape du projet.' },
    ab2_p22: { he: 'כחלק מהמחויבות שלנו לשקיפות, לביטחון ולסטנדרט ביצוע גבוה, כל פרויקט מצויד ומרושת בטרם תחילת העבודות במערך מצלמות אבטחה הפועל 24/7 ומחוברות לחדרי הבקרה והאבטחה של החברה והקבוצה.', ru: 'В рамках нашей приверженности прозрачности, безопасности и высокому стандарту исполнения каждый проект до начала работ оснащается системой камер видеонаблюдения, работающей 24/7 и подключённой к диспетчерским и охранным центрам компании и группы.', en: 'As part of our commitment to transparency, security and a high execution standard, every project is equipped and wired, before work begins, with a security camera system operating 24/7, connected to the control and security rooms of the company and the group.', fr: 'Dans le cadre de notre engagement envers la transparence, la sécurité et un haut standard d\'exécution, chaque projet est équipé et câblé, avant le début des travaux, d\'un système de caméras de sécurité fonctionnant 24h/24 et 7j/7, relié aux salles de contrôle et de sécurité de l\'entreprise et du groupe.' },
    ab2_p23: { he: 'המערכות מאפשרות מעקב ותיעוד שוטף אחר התקדמות העבודות, משלב הביצוע הראשון ועד להשלמת הפרויקט. תוך הקפדה על שקיפות, סדר ובקרה מקצועית לכל אורך התהליך.', ru: 'Системы обеспечивают постоянное отслеживание и документирование хода работ — от первого этапа реализации до завершения проекта — с соблюдением прозрачности, порядка и профессионального контроля на протяжении всего процесса.', en: 'The systems enable ongoing tracking and documentation of work progress, from the first execution stage until project completion, with attention to transparency, order and professional control throughout the process.', fr: 'Les systèmes permettent un suivi et une documentation continus de l\'avancement des travaux, depuis la première étape d\'exécution jusqu\'à l\'achèvement du projet, dans le respect de la transparence, de l\'ordre et d\'un contrôle professionnel tout au long du processus.' },
    ab2_s3: { he: 'האחריות שלנו לא מסתיימת עם מסירת הפרויקט.', ru: 'Наша ответственность не заканчивается передачей проекта.', en: 'Our responsibility does not end with the handover of the project.', fr: 'Notre responsabilité ne s\'arrête pas à la remise du projet.' },
    ab2_p24: { he: 'ב - <bdi><span class="gad-sp">GAD</span> MIVNUM</bdi> אנו מאמינים ששירות מקצועי נמדד לא רק באיכות הביצוע, אלא גם בשקט הנפשי שמקבל הלקוח לאחר סיום העבודות. עם מסירת הפרויקט הלקוח מקבל תעודת אחריות מסודרת ושירותי בדק בית, בהתאם לתנאי האחריות ותקנון הפרויקט שנבנה עבורו.', ru: 'В <bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> мы убеждены, что профессиональный сервис измеряется не только качеством исполнения, но и спокойствием клиента после завершения работ. При передаче проекта клиент получает оформленный гарантийный сертификат и услуги по проверке дома в соответствии с условиями гарантии и регламентом построенного для него проекта.', en: 'At <bdi><span class="gad-sp">GAD</span> MIVNIM</bdi> we believe that professional service is measured not only by the quality of execution, but also by the peace of mind the client enjoys after the work is completed. Upon handover of the project, the client receives a formal warranty certificate and home inspection services, in accordance with the warranty terms and the regulations of the project built for them.', fr: 'Chez <bdi><span class="gad-sp">GAD</span> MIVNIM</bdi>, nous croyons qu\'un service professionnel se mesure non seulement à la qualité de l\'exécution, mais aussi à la tranquillité d\'esprit du client après l\'achèvement des travaux. À la remise du projet, le client reçoit un certificat de garantie en bonne et due forme et des services d\'inspection du logement, conformément aux conditions de garantie et au règlement du projet construit pour lui.' },
    ab2_p25: { he: 'כך אנו מבטיחים ללקוחותינו כתובת מקצועית ואחראית גם לאחר השלמת הפרויקט מתוך מחויבות לאיכות, לאמינות ושביעות רצון לאורך זמן.', ru: 'Так мы гарантируем нашим клиентам профессиональный и ответственный адрес и после завершения проекта — из приверженности качеству, надёжности и долгосрочной удовлетворённости.', en: 'This is how we ensure our clients a professional and responsible address even after the project is completed, out of a commitment to quality, reliability and long-term satisfaction.', fr: 'Nous garantissons ainsi à nos clients un interlocuteur professionnel et responsable, même après l\'achèvement du projet, par engagement envers la qualité, la fiabilité et la satisfaction à long terme.' },
    ab_read_more: { he: 'המשך קריאה ←', ru: 'Читать далее →', en: 'Continue reading →', fr: 'Lire la suite →' },
    ab2_close: { he: '<span class="aq-l">בכל מקום במפה</span> <span class="aq-l"><span class="aq-brush">משנים את הדרך לבניה נכונה !</span></span>', ru: '<span class="aq-l">Повсюду на карте</span> <span class="aq-l">Меняем путь к правильному строительству!</span>', en: '<span class="aq-l">Everywhere on the map</span> <span class="aq-l">Changing the way to proper construction!</span>', fr: '<span class="aq-l">Partout sur la carte</span> <span class="aq-l">Nous changeons la façon de bien construire !</span>' },
    ab2_media_title: { he: 'מאז ועד היום...', ru: 'Тогда и сейчас...', en: 'Then and Now...', fr: "Hier et aujourd'hui..." },
    ab2_media_soon: { he: 'תמונה תתווסף בקרוב', ru: 'Фото скоро появится', en: 'Photo coming soon', fr: 'Photo bientôt disponible' },
    tm_h1: { he: 'הנהלה', ru: 'Руководство', en: 'Management', fr: 'Direction' },
    tm_h2: { he: 'אנשי משרד', ru: 'Офисные сотрудники', en: 'Office Staff', fr: 'Équipe de bureau' },
    tm_h3: { he: 'אנשי שטח', ru: 'Полевые команды', en: 'Field Teams', fr: 'Équipes de terrain' },

    /* ----- השירותים שלנו ----- */
    svc_eyebrow: { he: 'השירותים שלנו', ru: 'Наши услуги', en: 'Our Services', fr: 'Nos services' },
    svc_lead: { he: 'רמת תכנון תיאום ניהול פיקוח וביצוע מהגבוהות ביותר !', ru: 'Высочайший уровень проектирования, координации, управления, надзора и исполнения!', en: 'The highest level of planning, coordination, management, supervision and execution!', fr: 'Un niveau de planification, de coordination, de gestion, de supervision et d’exécution parmi les plus élevés !' },
    svc_b1: { he: 'אבטחה סגורה במעגל סגור 24/7', ru: 'Закрытая охрана, видеонаблюдение 24/7', en: 'Closed security, CCTV 24/7', fr: 'Sécurité fermée, circuit fermé 24/7' },
    svc_b3: { he: 'מתאמים לכם פרויקט מושלם', ru: 'Координируем для вас идеальный проект', en: 'Coordinating a perfect project for you', fr: 'Nous coordonnons pour vous un projet parfait' },
    svc_b4: { he: 'חשיבה מחוץ לקופסא', ru: 'Мышление вне рамок', en: 'Thinking outside the box', fr: 'Penser hors du cadre' },

    d1_title:  { he: 'חטיבת תכנון והנדסה', ru: 'Подразделение проектирования и инженерии', en: 'Planning & Engineering Division', fr: 'Division planification et ingénierie' },
    d1_slogan: { he: 'תכנון נכון , חיסכון מוכח', ru: 'Правильное проектирование — доказанная экономия', en: 'Right planning, proven savings', fr: 'Une bonne planification, une économie prouvée' },
    c11:  { he: 'תאום פרויקטים', ru: 'Координация проектов', en: 'Project Coordination', fr: 'Coordination de projets' },
    c11s: { he: 'מתאמים אתכם פרויקט מושלם', ru: 'Координируем с вами идеальный проект', en: 'Coordinating a perfect project with you', fr: 'Nous coordonnons avec vous un projet parfait' },
    c12:  { he: 'תכנון וליווי פרויקטים', ru: 'Планирование и сопровождение проектов', en: 'Project Planning & Guidance', fr: 'Planification et accompagnement de projets' },
    c12s: { he: 'מתכננים ומלווים אתכם בשותפות מלאה', ru: 'Планируем и сопровождаем вас в полном партнёрстве', en: 'Planning and guiding you in full partnership', fr: 'Nous planifions et vous accompagnons en partenariat complet' },
    c13:  { he: 'אדריכלות והנדסת מבנים', ru: 'Архитектура и инженерия зданий', en: 'Architecture & Structural Engineering', fr: 'Architecture et ingénierie des structures' },
    c13s: { he: 'נוגעים בפרטים הקטנים', ru: 'Внимательны к мелким деталям', en: 'Touching the smallest details', fr: 'Nous soignons les petits détails' },
    c14:  { he: 'עיצוב פנים והדמיות', ru: 'Дизайн интерьера и визуализации', en: 'Interior Design & Renderings', fr: 'Design d’intérieur et rendus' },
    c14s: { he: 'השלב הכי כיפי והמאתגר בפרויקט', ru: 'Самый приятный и сложный этап проекта', en: 'The most fun and challenging stage of the project', fr: 'L’étape la plus amusante et la plus stimulante du projet' },

    d2_title:  { he: 'חטיבת בינוי ותשתיות', ru: 'Подразделение строительства и инфраструктуры', en: 'Construction & Infrastructure Division', fr: 'Division construction et infrastructures' },
    d2_slogan: { he: 'בונים אתכם מבנה נכון', ru: 'Строим с вами правильное здание', en: 'Building the right structure with you', fr: 'Nous bâtissons avec vous une structure juste' },
    c21:  { he: 'בנייה והרחבות מבנים', ru: 'Строительство и расширение зданий', en: 'Construction & Building Extensions', fr: 'Construction et agrandissement de bâtiments' },
    c21s: { he: 'מבנה חדש נולד !', ru: 'Родилось новое здание!', en: 'A new building is born!', fr: 'Un nouveau bâtiment est né !' },
    c22:  { he: 'שיקום שחזור ושימור מבנים', ru: 'Реставрация, восстановление и сохранение зданий', en: 'Building Restoration & Preservation', fr: 'Réhabilitation, restauration et conservation de bâtiments' },
    c22s: { he: 'חובה לשמור על המבנה שלנו', ru: 'Обязаны беречь наше здание', en: 'We must preserve our building', fr: 'Il faut préserver notre bâtiment' },
    c23:  { he: 'שיפוצים והשבחת נכסים', ru: 'Ремонт и повышение стоимости недвижимости', en: 'Renovations & Property Upgrading', fr: 'Rénovations et valorisation de biens' },
    c23s: { he: 'נצייר לכם ציור חדש !', ru: 'Нарисуем вам новую картину!', en: 'We will paint you a new picture!', fr: 'Nous vous peindrons un nouveau tableau !' },
    c24:  { he: 'ליקויי בנייה', ru: 'Строительные дефекты', en: 'Construction Defects', fr: 'Défauts de construction' },
    c24s: { he: 'נתקן את זה !', ru: 'Мы это исправим!', en: 'We will fix it!', fr: 'Nous allons le réparer !' },
    c25:  { he: 'תשתיות ופיתוח', ru: 'Инфраструктура и благоустройство', en: 'Infrastructure & Development', fr: 'Infrastructures et aménagement' },
    c25s: { he: 'הכל מתחיל ביסודות טובים', ru: 'Всё начинается с хорошего фундамента', en: 'Everything starts with good foundations', fr: 'Tout commence par de bonnes fondations' },
    c26:  { he: 'אספלט וכבישים', ru: 'Асфальт и дороги', en: 'Asphalt & Roads', fr: 'Asphalte et routes' },
    c26s: { he: 'גם הכבשים צריכים להיות מושלמים', ru: 'Дороги тоже должны быть идеальными', en: 'The roads must be perfect too', fr: 'Les routes aussi doivent être parfaites' },
    c26s2:{ he: 'חובה לשמור על בטיחות בדרכים !', ru: 'Обязаны соблюдать безопасность на дорогах!', en: 'Road safety must be kept!', fr: 'Il faut préserver la sécurité routière !' },

    d3_title:  { he: 'חטיבת שותפויות נדל"ן', ru: 'Подразделение партнёрств в недвижимости', en: 'Real-Estate Partnerships Division', fr: 'Division partenariats immobiliers' },
    d3_slogan: { he: 'עושים שותפות מתוך כבוד הדדי וערכים משפחתיים', ru: 'Партнёрство на основе взаимного уважения и семейных ценностей', en: 'Partnering out of mutual respect and family values', fr: 'Nous nouons des partenariats dans le respect mutuel et les valeurs familiales' },
    d3_extra:  { he: 'אתם זה אנחנו !  ואנחנו זה אתם !  משפחה !', ru: 'Вы — это мы! А мы — это вы! Семья!', en: 'You are us! And we are you! Family!', fr: 'Vous, c’est nous ! Et nous, c’est vous ! Une famille !' },
    c31:  { he: 'תמ"א 38', ru: 'ТАМА 38', en: 'TAMA 38', fr: 'TAMA 38' },
    c31s: { he: 'נעשה את זה ביחד ובהצלחה גדולה', ru: 'Сделаем это вместе и с большим успехом', en: 'We will do it together, with great success', fr: 'Nous le ferons ensemble et avec un grand succès' },
    c32:  { he: 'פינוי בינוי', ru: 'Снос и новая застройка', en: 'Urban Renewal (Pinui-Binui)', fr: 'Rénovation urbaine (Pinui-Binui)' },
    c32s: { he: 'תמיד כיף לקבל חדש !', ru: 'Всегда приятно получать новое!', en: 'It is always fun to get something new!', fr: 'C’est toujours un plaisir de recevoir du neuf !' },

    c41:  { he: 'מערכות בידוד ואיטום', ru: 'Системы изоляции и гидроизоляции', en: 'Insulation & Waterproofing Systems', fr: 'Systèmes d’isolation et d’étanchéité' },
    c41s: { he: 'תמיד חשוב מבנה יבש', ru: 'Сухое здание — всегда важно', en: 'A dry building always matters', fr: 'Un bâtiment sec, c’est toujours important' },
    c42:  { he: 'עבודות בגבהים', ru: 'Высотные работы', en: 'Work at Heights', fr: 'Travaux en hauteur' },
    c42s: { he: 'פותרים לכם את הגובה', ru: 'Решаем для вас вопрос высоты', en: 'Solving the height for you', fr: 'Nous résolvons pour vous la hauteur' },
    c43:  { he: 'ניקוי חול והתזות', ru: 'Пескоструйная очистка и напыление', en: 'Sandblasting & Spraying', fr: 'Sablage et projection' },
    c43s: { he: 'תנקו אותי כבר', ru: 'Очистите меня уже', en: 'Clean me already', fr: 'Nettoyez-moi enfin' },
    c44:  { he: 'גגות רעפים ופרגולות', ru: 'Черепичные крыши и перголы', en: 'Tiled Roofs & Pergolas', fr: 'Toitures en tuiles et pergolas' },
    c44s: { he: 'יצירות עץ מושלמות', ru: 'Идеальные изделия из дерева', en: 'Perfect wood creations', fr: 'Des créations en bois parfaites' },
    c45:  { he: 'גננות ופיתוח סבבתי', ru: 'Озеленение и благоустройство территории', en: 'Gardening & Environmental Development', fr: 'Jardinage et aménagement paysager' },
    c45s: { he: 'לכל גינה אופי משלה', ru: 'У каждого сада свой характер', en: 'Every garden has its own character', fr: 'Chaque jardin a son propre caractère' },
    c46:  { he: 'גבס ודקורציה', ru: 'Гипсокартон и декор', en: 'Drywall & Decoration', fr: 'Plâtre et décoration' },
    c46s: { he: 'מעצבים יצירות', ru: 'Создаём произведения', en: 'Designing works of art', fr: 'Nous concevons des créations' },
    c47:  { he: 'צבע וציפויים', ru: 'Краска и покрытия', en: 'Paint & Coatings', fr: 'Peinture et revêtements' },
    c47s: { he: 'לכם רק נשאר לבחור את הצבע', ru: 'Вам осталось лишь выбрать цвет', en: 'All you have left is to choose the color', fr: 'Il ne vous reste plus qu’à choisir la couleur' },
    c47s2:{ he: 'איזה ריח טוב', ru: 'Какой приятный запах', en: 'What a good smell', fr: 'Quelle bonne odeur' },
    c48:  { he: 'אינסטלציה וביוב', ru: 'Сантехника и канализация', en: 'Plumbing & Sewage', fr: 'Plomberie et assainissement' },
    c49:  { he: 'חשמל ותקשורת', ru: 'Электрика и связь', en: 'Electricity & Communications', fr: 'Électricité et communications' },

    d5_title:  { he: 'חטיבת אחזקה וניהול מבנים', ru: 'Подразделение эксплуатации и управления зданиями', en: 'Building Maintenance & Management Division', fr: 'Division maintenance et gestion des bâtiments' },
    d5_slogan: { he: 'מובילים שינוי למבנה שלכם !', ru: 'Ведём перемены для вашего здания!', en: 'Leading change for your building!', fr: 'Nous menons le changement pour votre bâtiment !' },
    c51:  { he: 'ניהול ואחזקת מבני מגורים ומסחר', ru: 'Управление и обслуживание жилых и коммерческих зданий', en: 'Management & Maintenance of Residential and Commercial Buildings', fr: 'Gestion et entretien de bâtiments résidentiels et commerciaux' },
    c51s: { he: 'משנים אתכם דרך לתחזוקה נכונה', ru: 'Меняем с вами путь к правильному обслуживанию', en: 'Changing the way to proper maintenance with you', fr: 'Nous changeons avec vous la voie vers un entretien juste' },
    c52:  { he: 'תיווך נכסים', ru: 'Посредничество в недвижимости', en: 'Property Brokerage', fr: 'Courtage immobilier' },

    /* ----- הפרויקטים שלנו ----- */
    proj_eyebrow: { he: 'הפרויקטים שלנו', ru: 'Наши проекты', en: 'Our Projects', fr: 'Nos projets' },
    proj_h2: { he: 'מהמגזר הפרטי ועד המגזר הציבורי', ru: 'От частного сектора до общественного', en: 'From the private sector to the public sector', fr: 'Du secteur privé au secteur public' },
    ip_title2:    { he: 'מה אנחנו בונים עכשיו', ru: 'Что мы строим сейчас', en: 'What We Are Building Now', fr: 'Ce que nous construisons maintenant' },
    partners_eyebrow: { he: 'השותפים שלנו', ru: 'Наши партнёры', en: 'Our Partners', fr: 'Nos partenaires' },
    filter_all:      { he: 'הכל', ru: 'Все', en: 'All', fr: 'Tout' },
    p1: { he: 'יזמות ונדל"ן', ru: 'Девелопмент и недвижимость', en: 'Development & Real Estate', fr: 'Promotion et immobilier' },
    p3: { he: 'מבנים פרטיים', ru: 'Частные здания', en: 'Private Buildings', fr: 'Bâtiments privés' },
    p4: { he: 'מבנים ציבוריים', ru: 'Общественные здания', en: 'Public Buildings', fr: 'Bâtiments publics' },
    p5: { he: 'מבני מסחר וקניות', ru: 'Торговые здания', en: 'Commerce & Shopping Buildings', fr: 'Bâtiments de commerce et de shopping' },
    p6: { he: 'קניונים', ru: 'Торговые центры', en: 'Malls', fr: 'Centres commerciaux' },
    p7: { he: 'בתי מלונות', ru: 'Гостиницы', en: 'Hotels', fr: 'Hôtels' },
    p8: { he: 'בתי אב', ru: 'Дома для пожилых', en: 'Senior Homes', fr: 'Maisons de retraite' },
    p9: { he: 'מבנים מיוחדים', ru: 'Особые здания', en: 'Special Buildings', fr: 'Bâtiments spéciaux' },

    /* ----- השותפים שלנו ----- */
    partners_badge: { he: 'המותגים והחברות המובילים בישראל ובעולם', ru: 'Ведущие бренды и компании Израиля и мира', en: 'The leading brands and companies in Israel and worldwide', fr: 'Les marques et entreprises leaders en Israël et dans le monde' },
    partners_lead:  { he: 'בית טוב זה משפחה', ru: 'Хороший дом — это семья', en: 'A good home is family', fr: 'Une bonne maison, c’est une famille' },
    pt1:  { he: 'מטבחים', ru: 'Кухни', en: 'Kitchens', fr: 'Cuisines' },
    pt1s: { he: 'המטבח זה הלב של הבית', ru: 'Кухня — сердце дома', en: 'The kitchen is the heart of the home', fr: 'La cuisine est le cœur de la maison' },
    pt2:  { he: 'נגרות בהתאמה אישית', ru: 'Столярные изделия на заказ', en: 'Custom Carpentry', fr: 'Menuiserie sur mesure' },
    pt2s: { he: 'יוצרים אתכם אומנות חדשה', ru: 'Создаём с вами новое искусство', en: 'Creating new art with you', fr: 'Nous créons avec vous un art nouveau' },
    pt3:  { he: 'רהיטים מעוצבים', ru: 'Дизайнерская мебель', en: 'Designer Furniture', fr: 'Meubles design' },
    pt3s: { he: 'מצאתי את הרהיט החדש שלי', ru: 'Я нашёл свою новую мебель', en: 'I found my new furniture', fr: 'J’ai trouvé mon nouveau meuble' },
    pt4:  { he: 'ריצוף וחיפויים', ru: 'Плитка и облицовка', en: 'Flooring & Cladding', fr: 'Revêtements de sol et parements' },
    pt4s: { he: 'בחירה נכונה משנה את סגנון הבית והמבנה שלנו', ru: 'Правильный выбор меняет стиль нашего дома и здания', en: 'The right choice changes the style of our home and building', fr: 'Un bon choix change le style de notre maison et de notre bâtiment' },
    pt5:  { he: 'משטחים', ru: 'Столешницы', en: 'Countertops', fr: 'Plans de travail' },
    pt6:  { he: 'פרקטיים', ru: 'Паркет', en: 'Parquet', fr: 'Parquets' },
    pt7:  { he: 'צבעיים וציפויים', ru: 'Краски и покрытия', en: 'Paints & Coatings', fr: 'Peintures et revêtements' },
    pt8:  { he: 'כלים סניטריים', ru: 'Сантехника', en: 'Sanitary Ware', fr: 'Sanitaires' },
    pt9:  { he: 'ריהוט ואביזרי אמבטיה', ru: 'Мебель и аксессуары для ванной', en: 'Bathroom Furniture & Accessories', fr: 'Mobilier et accessoires de salle de bain' },
    pt10: { he: 'תאורה', ru: 'Освещение', en: 'Lighting', fr: 'Éclairage' },
    pt10s:{ he: 'אור מביא אור', ru: 'Свет приносит свет', en: 'Light brings light', fr: 'La lumière apporte la lumière' },
    pt11: { he: 'דלתות פנים', ru: 'Межкомнатные двери', en: 'Interior Doors', fr: 'Portes intérieures' },
    pt12: { he: 'דלתות כניסה', ru: 'Входные двери', en: 'Entrance Doors', fr: 'Portes d’entrée' },
    pt13: { he: 'שערים וגדרות', ru: 'Ворота и заборы', en: 'Gates & Fences', fr: 'Portails et clôtures' },
    pt14: { he: 'זגגות בנייה', ru: 'Строительное остекление', en: 'Building Glazing', fr: 'Vitrage de construction' },
    pt15: { he: 'מסגרות בנייה', ru: 'Строительные металлоконструкции', en: 'Building Metalwork', fr: 'Serrurerie de construction' },
    pt16: { he: 'אלומיניום', ru: 'Алюминий', en: 'Aluminum', fr: 'Aluminium' },
    pt17: { he: 'פרזול', ru: 'Фурнитура', en: 'Hardware', fr: 'Quincaillerie' },

    /* ----- הצוותים שלנו ----- */
    teams_slogan: { he: 'מצוינות ללא פשרות', ru: 'Совершенство без компромиссов', en: 'Excellence without compromise', fr: 'L’excellence sans compromis' },
    teams_h2: { he: 'מצוינות ללא פשרות', ru: 'Совершенство без компромиссов', en: 'Excellence without compromise', fr: 'L’excellence sans compromis' },
    teams_l1: { he: 'קבלני בית משותפים', ru: 'Подрядчики многоквартирных домов', en: 'Shared-building contractors', fr: 'Entrepreneurs de copropriétés' },
    teams_l2: { he: 'אמינות ומקצועיות ללא פשרות', ru: 'Надёжность и профессионализм без компромиссов', en: 'Reliability and professionalism without compromise', fr: 'Fiabilité et professionnalisme sans compromis' },
    teams_l3: { he: 'קבלנים מוסמכים', ru: 'Сертифицированные подрядчики', en: 'Certified contractors', fr: 'Entrepreneurs agréés' },

    /* ----- גלריה ----- */
    gal_title:  { he: 'גלריה / השראות', ru: 'Галерея / Вдохновение', en: 'Gallery / Inspiration', fr: 'Galerie / Inspiration' },
    gal_h2: { he: 'בנייה ועיצובים — לחלום ולהגשים !', ru: 'Строительство и дизайн — мечтать и воплощать !', en: 'Building and design — dream it and make it happen !', fr: 'Construction et design — rêver et réaliser !' },

    /* ----- מידע לאזרח ולבונה ----- */
    info_title: { he: 'מידע לאזרח ולבונה', ru: 'Информация для клиента и застройщика', en: 'Info for the Citizen & Builder', fr: 'Info pour le citoyen et le bâtisseur' },
    info_l1: { he: 'עם קצת ידע והכוונה נכונה', ru: 'Немного знаний и правильного наставления', en: 'With a little knowledge and the right guidance', fr: 'Avec un peu de savoir et un bon accompagnement' },
    info_l2: { he: 'כל אחד יכול לבנות את מבנה חיו !', ru: 'каждый может построить здание своей жизни!', en: 'anyone can build the building of their life!', fr: 'chacun peut bâtir le bâtiment de sa vie !' },
    info_l3: { he: 'חשבנו בשבילכם על הכל...', ru: 'Мы подумали для вас обо всём...', en: 'We thought of everything for you...', fr: 'Nous avons pensé à tout pour vous...' },
    info_l4: { he: 'מומלץ לשמוע ברמקול וליהנות מחוויית צפייה אתגרית בידע והכוונה לצרכים שלכם.     שותפים למבנה שלכם !', ru: 'Рекомендуем слушать через динамик и наслаждаться познавательным просмотром с ориентацией на ваши потребности. Партнёры вашего здания!', en: 'We recommend listening on a speaker and enjoying a challenging viewing experience of knowledge and guidance for your needs. Partners of your building!', fr: 'Nous recommandons d’écouter au haut-parleur et de profiter d’une expérience de visionnage stimulante, riche en savoir et en conseils adaptés à vos besoins. Partenaires de votre bâtiment !' },
    info_l5: { he: 'האתר מושמע בקריינות והסברה לבונה ולמשפץ', ru: 'Сайт озвучен дикторским сопровождением и пояснениями для строящего и ремонтирующего', en: 'The site is narrated with voice-over and explanations for the builder and renovator', fr: 'Le site est commenté en voix off avec des explications pour le bâtisseur et le rénovateur' },
    /* כרטיסי הנושאים ב-#info (כותרת + משפט) */
    ic_know: { he: 'מה חשוב לדעת', ru: 'Что важно знать', en: 'What you should know', fr: 'Ce qu’il faut savoir' },
    ic_tip:  { he: 'טיפ GAD MIVNIM', ru: 'Совет GAD MIVNIM', en: 'GAD MIVNIM tip', fr: 'Conseil GAD MIVNIM' },
    ic_cta:  { he: 'דברו איתנו ←', ru: 'Свяжитесь с нами →', en: 'Talk to us →', fr: 'Parlez-nous →' },
    media_label: { he: 'מסך פרסום', ru: 'Рекламный экран', en: 'Advertising screen', fr: 'Écran publicitaire' },
    media_1: { he: 'סרטון - משמעות הצבע הירוק', ru: 'Видео — значение зелёного цвета', en: 'Video — the meaning of the green color', fr: 'Vidéo — la signification de la couleur verte' },
    media_2: { he: 'תמונות רצות', ru: 'Бегущие фотографии', en: 'Running photos', fr: 'Photos défilantes' },
    media_3: { he: 'סרטונים של שלבי בניה', ru: 'Видео этапов строительства', en: 'Videos of construction stages', fr: 'Vidéos des étapes de construction' },

    /* ----- צור קשר / קוד משתמש ----- */
    ct_title: { he: 'המבנה שלכם שווה הרבה... והוא רק שלכם !', ru: 'Ваше здание стоит многого... и оно только ваше!', en: "Your building is worth a lot... and it's yours alone!", fr: "Votre bâtiment vaut beaucoup... et il n'appartient qu'à vous !" },
    ct_dear: { he: 'לקוחות יקרים', ru: 'Дорогие клиенты', en: 'Dear clients', fr: 'Chers clients' },
    ct_lead: { he: 'לצורך הבטחה על האתר והמשתמשים בו עליכם להירשם באמצעות מספרכם ושמכם וישלח אליכם קוד משתמש', ru: 'Для защиты сайта и его пользователей вам необходимо зарегистрироваться, указав ваш номер и имя, и вам будет отправлен код пользователя', en: 'To secure the site and its users, you must register with your number and name, and a user code will be sent to you', fr: 'Afin de sécuriser le site et ses utilisateurs, vous devez vous inscrire avec votre numéro et votre nom, et un code utilisateur vous sera envoyé' },
    f_first:  { he: 'שם', ru: 'Имя', en: 'First name', fr: 'Prénom' },
    f_last:   { he: 'משפחה', ru: 'Фамилия', en: 'Last name', fr: 'Nom' },
    f_lastname: { he: 'שם משפחה', ru: 'Фамилия', en: 'Last name', fr: 'Nom' },
    f_client_type: { he: 'סוג לקוח', ru: 'Тип клиента', en: 'Customer type', fr: 'Type de client' },
    f_client_choose: { he: 'בחרו סוג לקוח', ru: 'Выберите тип клиента', en: 'Choose a customer type', fr: 'Choisissez un type de client' },
    f_client_private: { he: 'לקוח פרטי', ru: 'Частный клиент', en: 'Private customer', fr: 'Client particulier' },
    f_client_business: { he: 'לקוח עסקי', ru: 'Корпоративный клиент', en: 'Business customer', fr: 'Client professionnel' },
    f_client_committee: { he: 'וועד בית', ru: 'Домовой комитет', en: 'Building committee', fr: 'Conseil de copropriété' },
    f_contact_person: { he: 'איש קשר', ru: 'Контактное лицо', en: 'Contact person', fr: 'Personne à contacter' },
    f_contact_role: { he: 'תפקיד', ru: 'Должность', en: 'Role', fr: 'Fonction' },
    f_contact_role_aria: { he: 'תפקיד איש הקשר', ru: 'Должность контактного лица', en: 'Contact person’s role', fr: 'Fonction de la personne à contacter' },
    f_visit_address: { he: "פרטי כתובת לביקור (חובה)", en: "Visit address (required)", ru: "Адрес для визита (обязательно)", fr: "Adresse de visite (obligatoire)" },
    f_contact_city: { he: "עיר", en: "City", ru: "Город", fr: "Ville" },
    f_contact_address: { he: "כתובת", en: "Address", ru: "Адрес", fr: "Adresse" },
    f_contact_street: { he: "שם הרחוב", en: "Street name", ru: "Название улицы", fr: "Nom de la rue" },
    f_contact_building: { he: "מספר בניין", en: "Building number", ru: "Номер дома", fr: "Numéro du bâtiment" },
    f_contact_floor: { he: "קומה", en: "Floor", ru: "Этаж", fr: "Étage" },
    f_contact_apartment: { he: "מספר דירה", en: "Apartment number", ru: "Номер квартиры", fr: "Numéro d’appartement" },
    ct_payment_method: { he: "אמצעי תשלום", en: "Payment method", ru: "Способ оплаты", fr: "Mode de paiement" },
    ct_payment_method_choose: { he: "בחרו אמצעי תשלום מועדף", en: "Choose a preferred payment method", ru: "Выберите предпочтительный способ оплаты", fr: "Choisissez votre mode de paiement préféré" },
    ct_payment_method_card: { he: "כרטיס אשראי", en: "Credit card", ru: "Банковская карта", fr: "Carte bancaire" },
    ct_payment_method_transfer: { he: "העברה בנקאית", en: "Bank transfer", ru: "Банковский перевод", fr: "Virement bancaire" },
    ct_payment_method_note: { he: "התשלום יתואם עם המשרד.", en: "Our office will coordinate payment.", ru: "Офис согласует с вами оплату.", fr: "Le bureau conviendra avec vous des modalités de paiement." },
    f_inquiry: { he: 'מהות הפנייה', ru: 'Тема обращения', en: 'Reason for contacting us', fr: 'Motif de votre demande' },
    ct_profession_title: { he: "סוג יועץ", en: "Consultant type", ru: "Тип специалиста", fr: "Type de consultant" },
    ct_profession_choose: { he: "בחרו סוג יועץ", en: "Choose a consultant", ru: "Выберите специалиста", fr: "Choisissez un consultant" },
    ct_profession_hourly_note: { he: "המחיר המוצג הוא על שעת ביקור אחת.<br>על כל שעת ביקור נוספת או חלק ממנה הלקוח יחויב אוטומטית.", en: "The displayed price covers one hour of the visit.<br>The customer will be charged automatically for each additional hour of the visit or part of an hour.", ru: "Указанная цена рассчитана на один час визита.<br>Плата за каждый дополнительный час визита или его часть будет списана автоматически.", fr: "Le prix affiché couvre une heure de visite.<br>Le client sera automatiquement facturé pour chaque heure de visite supplémentaire, même entamée." },
    ct_profession_consultant: { he: "יועץ/ת בנייה", en: "Construction consultant", ru: "Консультант по строительству", fr: "Conseiller en construction" },
    ct_profession_engineer: { he: "מהנדס/ת", en: "Engineer", ru: "Инженер", fr: "Ingénieur·e" },
    ct_profession_inspector: { he: "מפקח/ת", en: "Construction inspector", ru: "Инспектор строительных работ", fr: "Contrôleur des travaux" },
    ct_profession_architect: { he: "אדריכל/ת", en: "Architect", ru: "Архитектор", fr: "Architecte" },
    ct_profession_interior: { he: "מעצב/ת פנים", en: "Interior designer", ru: "Дизайнер интерьера", fr: "Designer d’intérieur" },
    ct_profession_price: { he: "מחיר", en: "Price", ru: "Цена", fr: "Prix" },
    ct_profession_price_error: { he: "לא ניתן לטעון כרגע את רשימת היועצים.", en: "The consultant list is currently unavailable.", ru: "Список специалистов сейчас недоступен.", fr: "La liste des consultants est actuellement indisponible." },
    ct_profession_retry: { he: "טעינה מחדש", en: "Try again", ru: "Повторить", fr: "Réessayer" },
    ct_profession_empty: { he: "אין כרגע יועצים ברשימה.", en: "There are currently no consultants on the list.", ru: "В списке пока нет специалистов.", fr: "La liste ne contient aucun consultant pour le moment." },
    ct_profession_waterproofing: { he: "יועץ איטום", en: "Waterproofing consultant", ru: "Консультант по гидроизоляции", fr: "Conseiller en étanchéité" },
    ct_profession_electrical_communications: { he: "יועץ חשמל ותקשורת", en: "Electrical and communications consultant", ru: "Консультант по электрике и системам связи", fr: "Conseiller en électricité et télécommunications" },
    ct_profession_plumbing_sewer: { he: "יועץ אינסטלציה וביוב", en: "Plumbing and sewerage consultant", ru: "Консультант по сантехнике и канализации", fr: "Conseiller en plomberie et assainissement" },
    ct_profession_work_at_height: { he: "יועץ עבודות גובה", en: "Work-at-height consultant", ru: "Консультант по высотным работам", fr: "Conseiller en travaux en hauteur" },
    ct_profession_drywall_decoration: { he: "יועץ גבס ודקורציה", en: "Drywall and decoration consultant", ru: "Консультант по гипсокартону и декору", fr: "Conseiller en plâtrerie et décoration" },
    ct_profession_landscaping: { he: "יועץ גננות ופיתוח סביבתי", en: "Gardening and landscape development consultant", ru: "Консультант по озеленению и благоустройству", fr: "Conseiller en jardinage et aménagement paysager" },
    ct_profession_roofing_pergolas: { he: "יועץ גגות רעפים ופרגולות", en: "Tile roofing and pergola consultant", ru: "Консультант по черепичным кровлям и перголам", fr: "Conseiller en toitures en tuiles et pergolas" },
    ct_profession_sandblasting_spraying: { he: "יועץ ניקוי חול והתזות", en: "Sandblasting and spray application consultant", ru: "Консультант по пескоструйной очистке и напылению", fr: "Conseiller en sablage et projection" },
    ct_profession_infrastructure_development: { he: "יועץ תשתיות ופיתוח", en: "Infrastructure and site development consultant", ru: "Консультант по инфраструктуре и освоению территорий", fr: "Conseiller en infrastructures et aménagement" },
    ct_profession_asphalt_roads: { he: "יועץ אספלט וכבישים", en: "Asphalt and roadworks consultant", ru: "Консультант по асфальтированию и дорожным работам", fr: "Conseiller en asphalte et travaux routiers" },
    ct_profession_renovation_property_improvement: { he: "יועץ שיפוצים והשבחת נכסים", en: "Renovation and property improvement consultant", ru: "Консультант по ремонту и улучшению недвижимости", fr: "Conseiller en rénovation et valorisation immobilière" },
    ct_profession_building_rehabilitation: { he: "יועץ שיקום מבנים", en: "Building rehabilitation consultant", ru: "Консультант по восстановлению зданий", fr: "Conseiller en réhabilitation de bâtiments" },
    ct_profession_building_construction_assembly: { he: "יועץ בניה והרכבת מבנים", en: "Building construction and assembly consultant", ru: "Консультант по строительству и монтажу зданий", fr: "Conseiller en construction et montage de bâtiments" },
    f_phone:  { he: 'טלפון', ru: 'Телефон', en: 'Phone', fr: 'Téléphone' },
    f_email: { he: "דוא\"ל", en: "Email", ru: "Эл. почта", fr: "E-mail" },
    ct_privacy_note: { he: "הפרטים שתמסרו ישמשו את GAD MIVNIM לטיפול בפנייתכם. אין חובה חוקית למסור אותם, אך בלעדיהם לא נוכל לטפל בפנייה. אפשר לפנות אלינו כדי לעיין בהם, לתקן או למחוק אותם.", en: "GAD MIVNIM will use the details you provide to handle your inquiry. You are not legally required to provide them, but without them we cannot handle it. You may contact us to view, correct or delete them.", ru: "GAD MIVNIM использует указанные вами данные для обработки вашего обращения. По закону вы не обязаны их предоставлять, но без них мы не сможем обработать обращение. Вы можете связаться с нами, чтобы посмотреть, исправить или удалить их.", fr: "GAD MIVNIM utilise les informations fournies pour traiter votre demande. Vous n’êtes pas légalement tenu de les communiquer, mais sans elles nous ne pourrons pas la traiter. Vous pouvez nous contacter pour les consulter, les corriger ou les supprimer." },
    ct_consent: { he: "קראתי את <a href=\"privacy.html\" target=\"_blank\" rel=\"noopener\">מדיניות הפרטיות</a> ואני מסכים/ה לשימוש בפרטיי לצורך הטיפול בפנייה", en: "I have read the <a href=\"privacy.html\" target=\"_blank\" rel=\"noopener\">privacy policy</a> and I agree to the use of my details to handle my inquiry", ru: "Я прочитал(а) <a href=\"privacy.html\" target=\"_blank\" rel=\"noopener\">политику конфиденциальности</a> и согласен(на) на использование моих данных для обработки обращения", fr: "J’ai lu la <a href=\"privacy.html\" target=\"_blank\" rel=\"noopener\">politique de confidentialité</a> et j’accepte l’utilisation de mes données pour traiter ma demande" },
    ct_consent_req: { he: "יש לאשר את מדיניות הפרטיות", en: "Please accept the privacy policy", ru: "Подтвердите согласие с политикой конфиденциальности", fr: "Veuillez accepter la politique de confidentialité" },
    f_notify: { he: "איך תרצו לקבל עדכונים?", en: "How would you like to receive updates?", ru: "Как вы хотите получать уведомления?", fr: "Comment souhaitez-vous recevoir les mises à jour ?" },
    f_notify_email: { he: "מייל", en: "Email", ru: "Эл. почта", fr: "E-mail" },
    f_notify_wa: { he: "וואטסאפ", en: "WhatsApp", ru: "WhatsApp", fr: "WhatsApp" },
    f_notify_note: { he: "נשלח אליכם רק עדכונים על הפנייה והביקור – לא פרסומות.", en: "We only send updates about your inquiry and visit – no advertising.", ru: "Мы отправляем только сообщения о вашем обращении и визите – без рекламы.", fr: "Nous envoyons uniquement des informations sur votre demande et la visite – aucune publicité." },
    f_notify_req: { he: "בחרו לפחות דרך אחת לקבלת עדכונים", en: "Choose at least one way to receive updates", ru: "Выберите хотя бы один способ получения уведомлений", fr: "Choisissez au moins un moyen de recevoir les mises à jour" },
    f_when: { he: "מתי נוח לכם לביקור?", en: "When is a visit convenient for you?", ru: "Когда вам удобно принять визит?", fr: "Quand une visite vous convient-elle ?" },
    f_when_optional: { he: "(לא חובה)", en: "(optional)", ru: "(необязательно)", fr: "(facultatif)" },
    f_when_date1: { he: "תאריך 1", en: "Date 1", ru: "Дата 1", fr: "Date 1" },
    f_when_date2: { he: "תאריך 2", en: "Date 2", ru: "Дата 2", fr: "Date 2" },
    f_when_date3: { he: "תאריך 3", en: "Date 3", ru: "Дата 3", fr: "Date 3" },
    f_when_hint: { he: "אפשר לבחור עד 3 תאריכים, ממחר ועד 60 יום קדימה. אין ביקורים בשבת.", en: "Choose up to 3 dates, from tomorrow and up to 60 days ahead. No visits on Saturdays.", ru: "Можно выбрать до 3 дат, начиная с завтрашнего дня и на 60 дней вперёд. По субботам визитов нет.", fr: "Choisissez jusqu’à 3 dates, à partir de demain et sur 60 jours. Pas de visites le samedi." },
    f_when_part: { he: "באיזה חלק של היום?", en: "What time of day?", ru: "В какое время дня?", fr: "À quel moment de la journée ?" },
    f_part_morning: { he: "בוקר ⁦8–12⁩", en: "Morning ⁦8–12⁩", ru: "Утро ⁦8–12⁩", fr: "Matin 8 h–12 h" },
    f_part_noon: { he: "צהריים ⁦12–15⁩", en: "Midday ⁦12–15⁩", ru: "День ⁦12–15⁩", fr: "Midi 12 h–15 h" },
    f_part_afternoon: { he: "אחר הצהריים ⁦15–19⁩", en: "Afternoon ⁦15–19⁩", ru: "Вторая половина дня ⁦15–19⁩", fr: "Après-midi 15 h–19 h" },
    f_when_bad: { he: "תאריך לא תקין", en: "Invalid date", ru: "Неверная дата", fr: "Date non valide" },
    f_when_past: { he: "בחרו תאריך ממחר ואילך", en: "Choose a date from tomorrow onwards", ru: "Выберите дату начиная с завтрашнего дня", fr: "Choisissez une date à partir de demain" },
    f_when_far: { he: "אפשר לבחור תאריך עד 60 יום קדימה", en: "Choose a date within the next 60 days", ru: "Выберите дату в пределах ближайших 60 дней", fr: "Choisissez une date dans les 60 prochains jours" },
    f_when_sat: { he: "לא קובעים ביקורים בשבת", en: "No visits on Saturdays", ru: "По субботам визитов нет", fr: "Pas de visites le samedi" },
    f_when_dup: { he: "התאריך הזה כבר נבחר", en: "This date is already selected", ru: "Эта дата уже выбрана", fr: "Cette date est déjà choisie" },
    ct_sent: { he: "תודה! פנייתכם התקבלה (מספר {n}). נחזור אליכם בהקדם.", en: "Thank you! Your inquiry was received (number {n}). We will get back to you soon.", ru: "Спасибо! Ваше обращение получено (номер {n}). Мы скоро свяжемся с вами.", fr: "Merci ! Votre demande a été reçue (numéro {n}). Nous vous répondrons rapidement." },
    ct_sent_plain: { he: "תודה! פנייתכם התקבלה. נחזור אליכם בהקדם.", en: "Thank you! Your inquiry was received. We will get back to you soon.", ru: "Спасибо! Ваше обращение получено. Мы скоро свяжемся с вами.", fr: "Merci ! Votre demande a été reçue. Nous vous répondrons rapidement." },
    ct_err_rate: { he: "נשלחו יותר מדי פניות. נסו שוב בעוד שעה, או התקשרו אלינו.", en: "Too many inquiries were sent. Try again in an hour, or call us.", ru: "Отправлено слишком много обращений. Повторите через час или позвоните нам.", fr: "Trop de demandes ont été envoyées. Réessayez dans une heure ou appelez-nous." },
    ct_err_send: { he: "לא הצלחנו לשלוח את הפנייה. נסו שוב, או התקשרו אלינו.", en: "We could not send your inquiry. Try again, or call us.", ru: "Не удалось отправить обращение. Повторите попытку или позвоните нам.", fr: "Impossible d’envoyer votre demande. Réessayez ou appelez-nous." },
    ct_err_field: { he: "ערך לא תקין — בדקו את השדה", en: "Invalid value — please check this field", ru: "Неверное значение — проверьте поле", fr: "Valeur non valide — vérifiez ce champ" },
    f_submit: { he: 'שלח', ru: 'Отправить', en: 'Send', fr: 'Envoyer' },
    f_success:{ he: 'קוד המשתמש בדרך אליכם..     תודה שבחרתם לצפות באתר הבית שלנו', ru: 'Код пользователя уже в пути.. спасибо, что выбрали наш домашний сайт', en: 'Your user code is on its way.. thank you for choosing to view our home site', fr: 'Votre code utilisateur est en route.. merci d’avoir choisi de visiter notre site maison' },

    /* ----- דפי חטיבות ----- */
    svc_back:     { he: 'חזרה לכל השירותים', ru: 'Назад ко всем услугам', en: 'Back to all services', fr: 'Retour à tous les services' },
    pg_d1: { he: 'חטיבת תכנון והנדסה | GAD MIVNIM', ru: 'Подразделение проектирования и инженерии | GAD MIVNIM', en: 'Planning & Engineering Division | GAD MIVNIM', fr: 'Division planification et ingénierie | GAD MIVNIM' },
    pg_d2: { he: 'חטיבת בינוי ותשתיות | GAD MIVNIM', ru: 'Подразделение строительства и инфраструктуры | GAD MIVNIM', en: 'Construction & Infrastructure Division | GAD MIVNIM', fr: 'Division construction et infrastructures | GAD MIVNIM' },
    pg_d3: { he: 'חטיבת שותפויות נדל"ן | GAD MIVNIM', ru: 'Подразделение партнёрств в недвижимости | GAD MIVNIM', en: 'Real-Estate Partnerships Division | GAD MIVNIM', fr: 'Division partenariats immobiliers | GAD MIVNIM' },
    pg_d5: { he: 'חטיבת אחזקה וניהול מבנים | GAD MIVNIM', ru: 'Подразделение эксплуатации и управления зданиями | GAD MIVNIM', en: 'Building Maintenance & Management Division | GAD MIVNIM', fr: 'Division maintenance et gestion des bâtiments | GAD MIVNIM' },

    /* ----- שותפים: קבוצות ודפים ----- */
    pgrp_back: { he: 'חזרה לכל השותפים', ru: 'Назад ко всем партнёрам', en: 'Back to all partners', fr: 'Retour à tous les partenaires' },
    pgrp1: { he: 'מטבחים, נגרות ורהיטים', ru: 'Кухни, столярные изделия и мебель', en: 'Kitchens, Carpentry & Furniture', fr: 'Cuisines, menuiserie et mobilier' },
    pgrp2: { he: 'ריצוף, חיפויים וצבעים', ru: 'Полы, облицовка и краски', en: 'Flooring, Cladding & Paints', fr: 'Revêtements de sol, parements et peintures' },
    pgrp3: { he: 'כלים סניטריים ותאורה', ru: 'Сантехника и освещение', en: 'Sanitary Ware & Lighting', fr: 'Sanitaires et éclairage' },
    pgrp4: { he: 'דלתות פנים וכניסה', ru: 'Межкомнатные и входные двери', en: 'Interior & Entrance Doors', fr: 'Portes intérieures et d’entrée' },
    pgrp5: { he: 'שערים, זגגות ומסגרות', ru: 'Ворота, остекление и рамы', en: 'Gates, Glazing & Frames', fr: 'Portails, vitrage et cadres' },
    pg_pgrp1: { he: 'מטבחים, נגרות ורהיטים | GAD MIVNIM', ru: 'Кухни, столярные изделия и мебель | GAD MIVNIM', en: 'Kitchens, Carpentry & Furniture | GAD MIVNIM', fr: 'Cuisines, menuiserie et mobilier | GAD MIVNIM' },
    pg_pgrp2: { he: 'ריצוף, חיפויים וצבעים | GAD MIVNIM', ru: 'Полы, облицовка и краски | GAD MIVNIM', en: 'Flooring, Cladding & Paints | GAD MIVNIM', fr: 'Revêtements de sol, parements et peintures | GAD MIVNIM' },
    pg_pgrp3: { he: 'כלים סניטריים ותאורה | GAD MIVNIM', ru: 'Сантехника и освещение | GAD MIVNIM', en: 'Sanitary Ware & Lighting | GAD MIVNIM', fr: 'Sanitaires et éclairage | GAD MIVNIM' },
    pg_pgrp4: { he: 'דלתות פנים וכניסה | GAD MIVNIM', ru: 'Межкомнатные и входные двери | GAD MIVNIM', en: 'Interior & Entrance Doors | GAD MIVNIM', fr: 'Portes intérieures et d’entrée | GAD MIVNIM' },
    pg_pgrp5: { he: 'שערים, זגגות ומסגרות | GAD MIVNIM', ru: 'Ворота, остекление и рамы | GAD MIVNIM', en: 'Gates, Glazing & Frames | GAD MIVNIM', fr: 'Portails, vitrage et cadres | GAD MIVNIM' },

    pg_infra: { he: 'תשתיות ופיתוח | GAD MIVNIM', ru: 'Инфраструктура и благоустройство | GAD MIVNIM', en: 'Infrastructure & Development | GAD MIVNIM', fr: 'Infrastructures et aménagement | GAD MIVNIM' },

    proj_back: { he: 'חזרה לכל הפרויקטים', ru: 'Назад ко всем проектам', en: 'Back to all projects', fr: 'Retour à tous les projets' },
    pg_commercial: { he: 'מבני מסחר וקניות | GAD MIVNIM', ru: 'Торговые здания | GAD MIVNIM', en: 'Commerce & Shopping | GAD MIVNIM', fr: 'Commerce et centres commerciaux | GAD MIVNIM' },

    pm_soon:  { he: 'תיאור הפרויקט יתווסף בקרוב', ru: 'Описание проекта скоро появится', en: 'Project description coming soon', fr: 'La description du projet sera bientôt ajoutée' },

    city_tlv: { he: 'תל אביב', ru: 'Тель-Авив', en: 'Tel Aviv', fr: 'Tel Aviv' },
    city_jlm: { he: 'ירושלים', ru: 'Иерусалим', en: 'Jerusalem', fr: 'Jérusalem' },

    pm_heading: { he: 'תיאור הפרויקט', ru: 'Описание проекта', en: 'Project description', fr: 'Description du projet' },

    proj_sector_soon: { he: 'פרויקטים במגזר זה יתווספו בקרוב', ru: 'Проекты в этом секторе скоро появятся', en: 'Projects in this sector coming soon', fr: 'Les projets de ce secteur seront bientôt ajoutés' },

    pm_gallery: { he: 'גלריית הפרויקט', ru: 'Галерея проекта', en: 'Project gallery', fr: 'Galerie du projet' },

    map_tap: { he: 'הקישו להפעלת המפה', ru: 'Нажмите, чтобы включить карту', en: 'Tap to activate the map', fr: 'Touchez pour activer la carte' },
    pm_close: { he: 'סגירה', ru: 'Закрыть', en: 'Close', fr: 'Fermer' },
    pt_slogan_soon: { he: 'סלוגן יתווסף בקרוב', ru: 'Слоган скоро появится', en: 'Slogan coming soon', fr: 'Slogan à venir' },
    pt_content_soon: { he: 'תוכן יתווסף בקרוב', ru: 'Скоро будет добавлено', en: 'Content coming soon', fr: 'Contenu à venir' },

    sector_all: { he: 'כל המגזרים', ru: 'Все секторы', en: 'All sectors', fr: 'Tous les secteurs' },
    sector_private: { he: 'מגזר פרטי', ru: 'Частный сектор', en: 'Private sector', fr: 'Secteur privé' },
    sector_biz_private: { he: 'מגזר עסקי פרטי', ru: 'Частный бизнес', en: 'Private business sector', fr: 'Secteur commercial privé' },
    sector_biz_public: { he: 'מגזר עסקי ציבורי', ru: 'Государственный сектор', en: 'Public business sector', fr: 'Secteur public' },

    pm_photos_soon: { he: 'תמונות הפרויקט יתווספו בקרוב', ru: 'Фотографии проекта скоро появятся', en: 'Project photos coming soon', fr: 'Les photos du projet seront bientôt ajoutées' },

    /* ----- Footer ----- */
    footer_l1:  { he: 'מקווים שהנהנתם לצפות באתר הבית שלנו', ru: 'Надеемся, вам понравился наш домашний сайт', en: 'We hope you enjoyed viewing our home site', fr: 'Nous espérons que vous avez apprécié la visite de notre site maison' },
    footer_l2:  { he: 'נשמח לראותם בין קהל לקוחותינו וממשפחת <bdi>G A D MIVNIM</bdi> בכל מקום במפה', ru: 'Будем рады видеть вас среди наших клиентов и семьи G A D MIVNIM — везде на карте', en: 'We would be glad to see you among our clients and the G A D MIVNIM family — everywhere on the map', fr: 'Nous serons ravis de vous compter parmi nos clients et la famille <bdi>G A D MIVNIM</bdi> — partout sur la carte' },
    footer_copy:{ he: '*** כל הזכויות שמורת לחברת גד מבנים בע"מ ואין לאף אדם או גוף כלשהו לעשות שום שימוש במוצג באתר לשום עניין ודבר.', ru: '*** Все права принадлежат компании «Гад Мивним» Лтд. Никто не вправе использовать представленное на сайте в каких-либо целях.', en: '*** All rights reserved to Gad Mivnim Ltd. No person or entity may make any use of what is presented on this site for any matter.', fr: '*** Tous droits réservés à la société Gad Mivnim Ltd. Aucune personne ni entité n’est autorisée à faire quelque usage que ce soit de ce qui est présenté sur le site, à quelque fin que ce soit.' },

    /* ----- מעטפת: דילוג, תפריט, כיתובי תמונות, פרסומות, נגישות ----- */
    skip: { he: 'דילוג לתוכן', en: 'Skip to content', ru: 'К содержанию', fr: 'Aller au contenu' },
    logo_home: { he: 'GAD MIVNIM — דף הבית', en: 'GAD MIVNIM — Home', ru: 'GAD MIVNIM — Главная', fr: 'GAD MIVNIM — Accueil' },
    nav_open: { he: 'פתיחת תפריט', en: 'Open menu', ru: 'Открыть меню', fr: 'Ouvrir le menu' },
    nav_close: { he: 'סגירת תפריט', en: 'Close menu', ru: 'Закрыть меню', fr: 'Fermer le menu' },
    nav_main: { he: 'תפריט ראשי', en: 'Main menu', ru: 'Главное меню', fr: 'Menu principal' },
    lb_close: { he: 'סגירה', en: 'Close', ru: 'Закрыть', fr: 'Fermer' },
    lb_prev: { he: 'הקודמת', en: 'Previous', ru: 'Предыдущая', fr: 'Précédente' },
    lb_next: { he: 'הבאה', en: 'Next', ru: 'Следующая', fr: 'Suivante' },
    lb_gallery: { he: 'גלריית הפרויקט', en: 'Project gallery', ru: 'Галерея проекта', fr: 'Galerie du projet' },
    pm_zoom: { he: 'הגדלת תמונה {n} מתוך {m}', en: 'Enlarge photo {n} of {m}', ru: 'Увеличить фото {n} из {m}', fr: 'Agrandir la photo {n} sur {m}' },
    pm_zoom_named: { he: 'הגדלת תמונה: {name}', en: 'Enlarge photo: {name}', ru: 'Увеличить фото: {name}', fr: 'Agrandir la photo : {name}' },
    photo_word: { he: 'תמונה', en: 'photo', ru: 'фото', fr: 'photo' },

    ad_badge: { he: 'פרסומת', en: 'Ad', ru: 'Реклама', fr: 'Publicité' },
    ad_tab: { he: 'פרסומות ▲', en: 'Ads ▲', ru: 'Реклама ▲', fr: 'Pubs ▲' },
    ad_open: { he: 'פתיחת הפרסומות', en: 'Open ads', ru: 'Открыть рекламу', fr: 'Ouvrir les publicités' },
    ad_min: { he: 'מזעור הפרסומות', en: 'Minimize ads', ru: 'Свернуть рекламу', fr: 'Réduire les publicités' },
    ad_min_tip: { he: 'מזעור', en: 'Minimize', ru: 'Свернуть', fr: 'Réduire' },
    ad_pause_rot: { he: 'השהיית החלפת הפרסומות', en: 'Pause ad rotation', ru: 'Пауза смены рекламы', fr: 'Pause du défilement' },
    ad_play_rot: { he: 'הפעלת החלפת הפרסומות', en: 'Resume ad rotation', ru: 'Продолжить смену рекламы', fr: 'Reprendre le défilement' },
    ad_next: { he: 'פרסומת הבאה', en: 'Next ad', ru: 'Следующая реклама', fr: 'Publicité suivante' },
    ad_shrink: { he: 'הקטנת החלון', en: 'Shrink the window', ru: 'Уменьшить окно', fr: 'Réduire la fenêtre' },
    ad_shrink_btn: { he: 'הקטנה ⤡', en: 'Shrink ⤡', ru: 'Меньше ⤡', fr: 'Réduire ⤡' },
    ad_player: { he: 'נגן הפרסומות', en: 'Ad player', ru: 'Проигрыватель рекламы', fr: 'Lecteur de publicités' },
    ad_pause: { he: 'עצירה', en: 'Pause', ru: 'Пауза', fr: 'Pause' },
    ad_play: { he: 'הפעלה', en: 'Play', ru: 'Воспроизведение', fr: 'Lecture' },
    ad_full: { he: 'מסך מלא', en: 'Full screen', ru: 'На весь экран', fr: 'Plein écran' },
    ad_full_tip: { he: 'הגדלה', en: 'Enlarge', ru: 'Увеличить', fr: 'Agrandir' },

    fe_phone: { he: 'מספר טלפון לא תקין – יש להזין 10 ספרות (⁦05X-XXXXXXX⁩)', en: 'Invalid phone number – enter 10 digits (⁦05X-XXXXXXX⁩)', ru: 'Неверный номер телефона — введите 10 цифр (⁦05X-XXXXXXX⁩)', fr: 'Numéro de téléphone invalide – saisissez 10 chiffres (⁦05X-XXXXXXX⁩)' },
    fe_email: { he: 'כתובת דוא"ל לא תקינה', en: 'Invalid email address', ru: 'Неверный адрес эл. почты', fr: 'Adresse e-mail invalide' },
    fe_required: { he: 'שדה חובה', en: 'Required field', ru: 'Обязательное поле', fr: 'Champ obligatoire' },
    fe_fill: { he: 'יש למלא {x}', en: 'Please fill in {x}', ru: 'Заполните поле «{x}»', fr: 'Veuillez renseigner {x}' },
    fe_fix_one: { he: 'יש לתקן שדה אחד', en: 'Please correct 1 field', ru: 'Исправьте 1 поле', fr: 'Veuillez corriger 1 champ' },
    fe_fix_n: { he: 'יש לתקן {n} שדות', en: 'Please correct {n} fields', ru: 'Исправьте {n} полей', fr: 'Veuillez corriger {n} champs' },

    a11y_open: { he: 'פתיחת תפריט נגישות', en: 'Open accessibility menu', ru: 'Открыть меню доступности', fr: 'Ouvrir le menu d’accessibilité' },
    a11y_close: { he: 'סגירת תפריט נגישות', en: 'Close accessibility menu', ru: 'Закрыть меню доступности', fr: 'Fermer le menu d’accessibilité' },
    a11y_title: { he: 'תפריט נגישות', en: 'Accessibility menu', ru: 'Меню доступности', fr: 'Menu d’accessibilité' },
    a11y_text: { he: 'גודל טקסט', en: 'Text size', ru: 'Размер текста', fr: 'Taille du texte' },
    a11y_text_group: { he: 'שינוי גודל טקסט', en: 'Change text size', ru: 'Изменить размер текста', fr: 'Modifier la taille du texte' },
    a11y_minus: { he: 'הקטנת טקסט', en: 'Decrease text size', ru: 'Уменьшить текст', fr: 'Réduire le texte' },
    a11y_plus: { he: 'הגדלת טקסט', en: 'Increase text size', ru: 'Увеличить текст', fr: 'Agrandir le texte' },
    a11y_size_now: { he: 'גודל נוכחי', en: 'Current size', ru: 'Текущий размер', fr: 'Taille actuelle' },
    a11y_contrast: { he: 'ניגודיות גבוהה', en: 'High contrast', ru: 'Высокая контрастность', fr: 'Contraste élevé' },
    a11y_gray: { he: 'גווני אפור', en: 'Grayscale', ru: 'Оттенки серого', fr: 'Niveaux de gris' },
    a11y_links: { he: 'הדגשת קישורים', en: 'Highlight links', ru: 'Выделить ссылки', fr: 'Surligner les liens' },
    a11y_font: { he: 'פונט קריא', en: 'Readable font', ru: 'Читаемый шрифт', fr: 'Police lisible' },
    a11y_motion: { he: 'עצירת אנימציות', en: 'Stop animations', ru: 'Остановить анимации', fr: 'Arrêter les animations' },
    a11y_cursor: { he: 'סמן גדול', en: 'Large cursor', ru: 'Крупный курсор', fr: 'Curseur agrandi' },
    a11y_undo: { he: '↩ חזרה לשלב הקודם', en: '↩ Undo last step', ru: '↩ Шаг назад', fr: '↩ Revenir à l’étape précédente' },
    a11y_reset: { he: 'איפוס — חזרה להגדרות המקוריות', en: 'Reset — back to the original settings', ru: 'Сброс — вернуться к исходным настройкам', fr: 'Réinitialiser — revenir aux réglages d’origine' },
    a11y_statement: { he: 'הצהרת נגישות', en: 'Accessibility statement', ru: 'Заявление о доступности', fr: 'Déclaration d’accessibilité' },
    a11y_stmt_close: { he: 'סגירת ההצהרה', en: 'Close the statement', ru: 'Закрыть заявление', fr: 'Fermer la déclaration' },
    a11y_p1: { he: 'חברת <strong>גד מבנים בע"מ</strong> רואה חשיבות רבה במתן שירות שוויוני לכלל הלקוחות ובשיפור השירות הניתן לאנשים עם מוגבלות. אנו משקיעים מאמצים ומשאבים רבים בהנגשת אתר האינטרנט שלנו, מתוך אמונה שלכל אדם מגיעה הזכות לחיות בשוויון, בכבוד, בנוחות ובעצמאות.', en: '<strong>Gad Mivnim Ltd.</strong> attaches great importance to equal service for all clients and to improving the service offered to people with disabilities. We invest substantial effort and resources in making our website accessible, in the belief that every person has the right to live in equality, dignity, comfort and independence.', ru: 'Компания <strong>«Гад Мивним» Лтд.</strong> придаёт большое значение равному обслуживанию всех клиентов и улучшению сервиса для людей с инвалидностью. Мы вкладываем значительные усилия и ресурсы в доступность нашего сайта, исходя из убеждения, что каждый человек имеет право жить в равенстве, достоинстве, комфорте и независимости.', fr: 'La société <strong>Gad Mivnim Ltd.</strong> attache une grande importance à un service égal pour tous les clients et à l’amélioration du service offert aux personnes en situation de handicap. Nous investissons d’importants efforts et ressources pour rendre notre site accessible, convaincus que chacun a le droit de vivre dans l’égalité, la dignité, le confort et l’autonomie.' },
    a11y_p2: { he: 'אתר זה עומד בדרישות תקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע"ג-2013, והונגש בהתאם לתקן הישראלי <strong>ת"י 5568</strong> לנגישות תכני אינטרנט ברמת AA, המבוסס על הנחיות <strong>WCAG 2.0</strong> של ארגון W3C.', en: 'This site meets the requirements of the Equal Rights for Persons with Disabilities Regulations (Service Accessibility Adjustments), 5773-2013, and has been made accessible according to Israeli Standard <strong>IS 5568</strong> for web content accessibility at level AA, based on the <strong>WCAG 2.0</strong> guidelines of the W3C.', ru: 'Этот сайт соответствует требованиям Правил о равных правах людей с инвалидностью (адаптация услуг), 5773-2013, и адаптирован по израильскому стандарту <strong>IS 5568</strong> доступности интернет-контента на уровне AA, основанному на рекомендациях <strong>WCAG 2.0</strong> консорциума W3C.', fr: 'Ce site répond aux exigences du règlement israélien sur l’égalité des droits des personnes handicapées (adaptations d’accessibilité du service), 5773-2013, et a été rendu accessible selon la norme israélienne <strong>IS 5568</strong> d’accessibilité des contenus web au niveau AA, fondée sur les règles <strong>WCAG 2.0</strong> du W3C.' },
    a11y_p3: { he: 'באתר מוטמע תפריט נגישות המאפשר, בין היתר:', en: 'The site includes an accessibility menu that allows you, among other things, to:', ru: 'На сайте есть меню доступности, которое позволяет, в частности:', fr: 'Le site intègre un menu d’accessibilité qui permet notamment de :' },
    a11y_li1: { he: 'הגדלה והקטנה של גודל הטקסט', en: 'Increase and decrease the text size', ru: 'Увеличивать и уменьшать размер текста', fr: 'Agrandir et réduire la taille du texte' },
    a11y_li2: { he: 'הפעלת ניגודיות גבוהה וגווני אפור', en: 'Turn on high contrast and grayscale', ru: 'Включать высокую контрастность и оттенки серого', fr: 'Activer le contraste élevé et les niveaux de gris' },
    a11y_li3: { he: 'הדגשת קישורים ומעבר לפונט קריא', en: 'Highlight links and switch to a readable font', ru: 'Выделять ссылки и переключаться на читаемый шрифт', fr: 'Surligner les liens et passer à une police lisible' },
    a11y_li4: { he: 'עצירת אנימציות ותנועה באתר', en: 'Stop animations and motion on the site', ru: 'Останавливать анимации и движение на сайте', fr: 'Arrêter les animations et le mouvement sur le site' },
    a11y_li5: { he: 'הגדלת סמן העכבר', en: 'Enlarge the mouse cursor', ru: 'Увеличивать курсор мыши', fr: 'Agrandir le curseur de la souris' },
    a11y_li6: { he: 'ניווט מלא באמצעות מקלדת', en: 'Full keyboard navigation', ru: 'Полностью перемещаться с клавиатуры', fr: 'Naviguer entièrement au clavier' },
    a11y_p4: { he: 'אנו ממשיכים במאמצים לשפר את נגישות האתר כחלק ממחויבותנו לאפשר שימוש בו עבור כלל האוכלוסייה, לרבות אנשים עם מוגבלות.', en: 'We continue working to improve the site’s accessibility, as part of our commitment to make it usable by the entire public, including people with disabilities.', ru: 'Мы продолжаем улучшать доступность сайта в рамках обязательства сделать его удобным для всех, включая людей с инвалидностью.', fr: 'Nous poursuivons nos efforts pour améliorer l’accessibilité du site, dans le cadre de notre engagement à le rendre utilisable par l’ensemble du public, y compris les personnes en situation de handicap.' },
    a11y_p5: { he: '<strong>נתקלתם בבעיית נגישות?</strong> נשמח לקבל את פנייתכם. ניתן ליצור עמנו קשר באמצעות <a href="contact.html" class="js-a11y-close-to-contact">טופס יצירת הקשר</a> באתר, ואנו נטפל בפנייה בהקדם האפשרי.', en: '<strong>Found an accessibility problem?</strong> We would be glad to hear from you. You can reach us through the <a href="contact.html" class="js-a11y-close-to-contact">contact form</a> on the site, and we will handle your message as soon as we can.', ru: '<strong>Столкнулись с проблемой доступности?</strong> Будем рады вашему обращению. Свяжитесь с нами через <a href="contact.html" class="js-a11y-close-to-contact">форму обратной связи</a> на сайте, и мы ответим как можно скорее.', fr: '<strong>Vous avez rencontré un problème d’accessibilité ?</strong> Nous serons heureux de vous lire. Écrivez-nous via le <a href="contact.html" class="js-a11y-close-to-contact">formulaire de contact</a> du site, et nous traiterons votre message dès que possible.' },
    a11y_updated: { he: 'הצהרת נגישות זו עודכנה בחודש יולי 2026.', en: 'This accessibility statement was updated in July 2026.', ru: 'Это заявление о доступности обновлено в июле 2026 года.', fr: 'Cette déclaration d’accessibilité a été mise à jour en juillet 2026.' },

    /* ----- מדיניות פרטיות (טיוטה) ----- */
    pv_draft: { he: 'טיוטה – לאישור עורך הדין', en: 'Draft – pending lawyer approval', ru: 'Черновик — на утверждение юриста', fr: 'Brouillon – en attente de validation juridique' },
    pv_title: { he: 'מדיניות פרטיות – GAD MIVNIM', en: 'Privacy policy – GAD MIVNIM', ru: 'Политика конфиденциальности — GAD MIVNIM', fr: 'Politique de confidentialité – GAD MIVNIM' },
    pv_note: { he: 'הנוסח שלהלן הוא מסגרת זמנית בלבד. הוא אינו הנוסח המחייב ויוחלף בנוסח שיאושר על ידי עורך הדין.', en: 'The text below is a temporary framework only. It is not the binding wording and will be replaced by a text approved by the lawyer.', ru: 'Текст ниже — лишь временная рамка. Он не является обязательной редакцией и будет заменён текстом, утверждённым юристом.', fr: 'Le texte ci-dessous n’est qu’un cadre provisoire. Il ne constitue pas la rédaction contraignante et sera remplacé par un texte approuvé par l’avocat.' },
    pv_h1: { he: '1. איזה מידע נאסף', en: '1. What information is collected', ru: '1. Какие данные собираются', fr: '1. Quelles informations sont collectées' },
    pv_p1: { he: '[לאישור עורך הדין] פרטים שנמסרים בטפסי האתר: שם, טלפון, דוא"ל, כתובת, מספר זיהוי / ח.פ, תחומי עיסוק, מסמכים שהועלו, חתימה דיגיטלית, וכן כתובת IP וסוג הדפדפן בעת חתימה על ההסכם.', en: '[Pending lawyer approval] Details submitted in the site forms: name, phone, email, address, ID / company number, fields of work, uploaded documents, a digital signature, and the IP address and browser type at the time the agreement is signed.', ru: '[На утверждение юриста] Данные из форм сайта: имя, телефон, эл. почта, адрес, номер удостоверения / компании, сферы деятельности, загруженные документы, цифровая подпись, а также IP-адрес и тип браузера в момент подписания соглашения.', fr: '[En attente de validation juridique] Informations transmises dans les formulaires du site : nom, téléphone, e-mail, adresse, numéro d’identité / de société, domaines d’activité, documents téléversés, signature numérique, ainsi que l’adresse IP et le type de navigateur au moment de la signature de l’accord.' },
    pv_h2: { he: '2. לשם מה המידע משמש', en: '2. What the information is used for', ru: '2. Для чего используются данные', fr: '2. À quoi servent les informations' },
    pv_p2: { he: '[לאישור עורך הדין] בדיקת בקשות הצטרפות, ניהול מאגר קבלני הבית, יצירת קשר, תיעוד ההסכמה להסכם ההצטרפות.', en: '[Pending lawyer approval] Reviewing join requests, managing the home-contractors pool, getting in touch, and recording consent to the membership agreement.', ru: '[На утверждение юриста] Рассмотрение заявок на вступление, ведение базы подрядчиков, связь с вами и фиксация согласия с договором о присоединении.', fr: '[En attente de validation juridique] Examen des demandes d’adhésion, gestion du réseau d’entrepreneurs partenaires, prise de contact et preuve du consentement à l’accord d’adhésion.' },
    pv_h3: { he: '3. שמירה ואבטחה', en: '3. Storage and security', ru: '3. Хранение и защита', fr: '3. Conservation et sécurité' },
    pv_p3: { he: '[לאישור עורך הדין] המסמכים והחתימות נשמרים באחסון פרטי ונגישים רק למנהלי המערכת. פרטי כרטיס אשראי אינם נשמרים באתר — התשלום מתבצע בעמוד מאובטח של חברת הסליקה.', en: '[Pending lawyer approval] Documents and signatures are kept in private storage and are accessible only to the system administrators. Card details are not stored on the site — payment takes place on the secure page of the payment company.', ru: '[На утверждение юриста] Документы и подписи хранятся в закрытом хранилище и доступны только администраторам системы. Данные банковской карты на сайте не сохраняются — оплата проходит на защищённой странице платёжной компании.', fr: '[En attente de validation juridique] Les documents et les signatures sont conservés dans un stockage privé, accessible aux seuls administrateurs. Les données de carte bancaire ne sont pas enregistrées sur le site — le paiement s’effectue sur la page sécurisée du prestataire de paiement.' },
    pv_h4: { he: '4. מסירת מידע לצד שלישי', en: '4. Sharing information with third parties', ru: '4. Передача данных третьим лицам', fr: '4. Communication à des tiers' },
    pv_p4: { he: '[לאישור עורך הדין]', en: '[Pending lawyer approval]', ru: '[На утверждение юриста]', fr: '[En attente de validation juridique]' },
    pv_h5: { he: '5. זכויות עיון, תיקון ומחיקה', en: '5. Rights to access, correct and delete', ru: '5. Права на доступ, исправление и удаление', fr: '5. Droits d’accès, de rectification et d’effacement' },
    pv_p5: { he: '[לאישור עורך הדין] לפניות: [כתובת דוא"ל לפניות פרטיות] · טלפון 05X-XXXXXXX', en: '[Pending lawyer approval] Contact: [privacy email address] · phone 05X-XXXXXXX', ru: '[На утверждение юриста] Обращения: [адрес эл. почты по вопросам конфиденциальности] · телефон 05X-XXXXXXX', fr: '[En attente de validation juridique] Contact : [adresse e-mail confidentialité] · téléphone 05X-XXXXXXX' },
    pv_h6: { he: '6. פרסומות בדף הבית', en: '6. Ads on the home page', ru: '6. Реклама на главной странице', fr: '6. Publicités sur la page d’accueil' },
    pv_p6: { he: '[לאישור עורך הדין] בדף הבית מוצגות פרסומות של החברה ושל שותפיה, המסומנות כ\'פרסומת\'. לחיצה על פרסומת מעבירה לאתר המפרסם, שמדיניותו חלה עליו. הצגת הפרסומות אינה כרוכה באיסוף מידע עליכם.', en: '[Pending lawyer approval] The home page shows ads of the company and its partners, marked as an “Ad”. Clicking an ad takes you to the advertiser’s site, which has its own policy. Showing the ads does not involve collecting information about you.', ru: '[На утверждение юриста] На главной показываются объявления компании и её партнёров с пометкой «Реклама». Нажатие открывает сайт рекламодателя, на который распространяется его политика. Показ рекламы не связан со сбором сведений о вас.', fr: '[En attente de validation juridique] La page d’accueil affiche des publicités de la société et de ses partenaires, signalées comme « Publicité ». Un clic mène vers le site de l’annonceur, soumis à sa propre politique. L’affichage de ces publicités ne s’accompagne d’aucune collecte d’informations vous concernant.' },
    pv_h7: { he: '7. אחסון פונקציונלי בדפדפן', en: '7. Functional storage in the browser', ru: '7. Функциональное хранение в браузере', fr: '7. Stockage fonctionnel dans le navigateur' },
    pv_p7: { he: '[לאישור עורך הדין] האתר שומר בדפדפן שלכם, לצורך תפעול בלבד ובלי שליחה לשום גורם, נתונים כמו העדפות נגישות ושפה. בנוגע לחלון הפרסומות נשמרים שני נתונים נוספים ב-localStorage: גודל חלון הפרסומות שחושב לגודל המסך (gm:ads-geo) ומועד הפתיחה האחרון של החלון הגדול (gm:ads-large-at, בהגדרת תדירות של 24 שעות), וכן סימונים בזיכרון הזמני של הדפדפן (sessionStorage: gm:ads-state — מצב החלון (מוצג/ממוזער), הפרסומת הנוכחית והשנייה בסרטון בין עמודים באותו ביקור, gm:ads-list — רשימת הפרסומות לביקור, gm:ads-large-shown — החלון הגדול כבר הוצג בביקור הנוכחי). אין בהם מידע אישי.', en: '[Pending lawyer approval] The site stores data in your browser for operation only, and sends it nowhere — for example accessibility and language preferences. For the ad window, two further values are kept in localStorage: the ad-window size calculated for the screen (gm:ads-geo) and the last time the large window was opened (gm:ads-large-at, on a 24-hour cadence), plus markers in the browser’s temporary memory (sessionStorage: gm:ads-state — window state (shown/minimized), the current ad and the video position between pages in the same visit; gm:ads-list — the ads for this visit; gm:ads-large-shown — the large window was already shown in this visit). None of this is personal information.', ru: '[На утверждение юриста] Сайт сохраняет в вашем браузере, только для работы и никуда не отправляя, такие данные, как настройки доступности и языка. Для окна рекламы в localStorage хранятся ещё два значения: размер окна, рассчитанный под экран (gm:ads-geo), и время последнего открытия большого окна (gm:ads-large-at, с интервалом 24 часа), а также пометки во временной памяти браузера (sessionStorage: gm:ads-state — состояние окна (показано/свёрнуто), текущее объявление и секунда ролика между страницами одного визита; gm:ads-list — список объявлений визита; gm:ads-large-shown — большое окно уже показывалось в этом визите). Личных данных в них нет.', fr: '[En attente de validation juridique] Le site enregistre dans votre navigateur, uniquement pour fonctionner et sans rien transmettre, des données telles que les préférences d’accessibilité et de langue. Pour la fenêtre publicitaire, deux valeurs supplémentaires sont conservées dans localStorage : la taille de fenêtre calculée pour l’écran (gm:ads-geo) et l’heure de la dernière ouverture de la grande fenêtre (gm:ads-large-at, selon une cadence de 24 heures), ainsi que des repères dans la mémoire temporaire du navigateur (sessionStorage : gm:ads-state — état de la fenêtre (affichée/réduite), la publicité en cours et la seconde de la vidéo d’une page à l’autre au cours de la même visite ; gm:ads-list — la liste des publicités de la visite ; gm:ads-large-shown — la grande fenêtre a déjà été affichée lors de cette visite). Aucune de ces données n’est personnelle.' },
    pv_h8: { he: "8. פניות מטופס \"שירות לקוחות\"", en: "8. Inquiries from the “Customer service” form", ru: "8. Обращения через форму «Служба поддержки»", fr: "8. Demandes envoyées par le formulaire « Service client »" },
    pv_p8: { he: "[לאישור עורך הדין] בטופס נאספים שם, טלפון, דוא\"ל, כתובת לביקור, סוג לקוח, איש קשר ותפקיד, סוג היועץ ואמצעי התשלום שנבחרו, תוכן הפנייה, כתובת IP וסוג הדפדפן. המידע משמש לטיפול בפנייה בלבד, ונגיש רק לאנשי צוות מורשים. פניות שנסגרו או סומנו כספאם נמחקות אוטומטית לאחר 24 חודשים.", en: "[Pending lawyer approval] The form collects name, phone, email, visit address, customer type, contact person and role, the selected consultant and payment method, the inquiry text, IP address and browser type. The data is used only to handle the inquiry and is available to authorised staff only. Inquiries that were closed or marked as spam are deleted automatically after 24 months.", ru: "[На согласовании у юриста] Через форму собираются имя, телефон, эл. почта, адрес визита, тип клиента, контактное лицо и должность, выбранный консультант и способ оплаты, текст обращения, IP-адрес и тип браузера. Данные используются только для обработки обращения и доступны только уполномоченным сотрудникам. Закрытые или отмеченные как спам обращения автоматически удаляются через 24 месяца.", fr: "[En attente de validation par l’avocat] Le formulaire recueille le nom, le téléphone, l’e-mail, l’adresse de visite, le type de client, la personne de contact et sa fonction, le consultant et le moyen de paiement choisis, le texte de la demande, l’adresse IP et le type de navigateur. Ces données servent uniquement au traitement de la demande et ne sont accessibles qu’au personnel autorisé. Les demandes closes ou signalées comme spam sont supprimées automatiquement après 24 mois." },
    pv_h9: { he: "9. עדכונים על פנייה ועל ביקור", en: "9. Updates about an inquiry and a visit", ru: "9. Уведомления об обращении и визите", fr: "9. Informations sur la demande et la visite" },
    pv_p9: { he: "[לאישור עורך הדין] עדכונים על ביקור (קביעה, שינוי מועד, ביטול ותזכורת) נשלחים בדוא\"ל ו/או בוואטסאפ לפי בחירתכם בטופס. אלה הודעות שירות על הפנייה והביקור ולא דברי פרסומת. בהודעה יש קישור אישי לאישור הביקור או לבקשה לשינוי מועד, שתוקפו עד יומיים אחרי הביקור. כשנעשה שימוש בקישור נשמרת כתובת ה-IP לזמן קצר (עד יממה) להגנה מפני שימוש לרעה.", en: "[Pending lawyer approval] Visit updates (scheduling, rescheduling, cancellation and a reminder) are sent by email and/or WhatsApp according to your choice in the form. These are service messages about your inquiry and visit, not advertising. A message contains a personal link to confirm the visit or ask for another time, valid until two days after the visit. When the link is used, the IP address is kept briefly (up to a day) to prevent abuse.", ru: "[На согласовании у юриста] Уведомления о визите (назначение, перенос, отмена и напоминание) отправляются по эл. почте и/или в WhatsApp в соответствии с вашим выбором в форме. Это служебные сообщения о вашем обращении и визите, а не реклама. В сообщении есть личная ссылка для подтверждения визита или запроса другого времени, действующая до двух дней после визита. При использовании ссылки IP-адрес кратковременно (до суток) сохраняется для защиты от злоупотреблений.", fr: "[En attente de validation par l’avocat] Les informations sur la visite (planification, changement de date, annulation et rappel) sont envoyées par e-mail et/ou WhatsApp selon votre choix dans le formulaire. Il s’agit de messages de service concernant votre demande et la visite, et non de publicité. Le message contient un lien personnel pour confirmer la visite ou demander un autre créneau, valable jusqu’à deux jours après la visite. Lors de l’utilisation du lien, l’adresse IP est conservée brièvement (jusqu’à un jour) pour prévenir les abus." },
    pv_updated: { he: 'עדכון אחרון: [תאריך]', en: 'Last updated: [date]', ru: 'Последнее обновление: [дата]', fr: 'Dernière mise à jour : [date]' },
    pv_back: { he: '→ חזרה לאתר', en: '← Back to the site', ru: '← Назад на сайт', fr: '← Retour au site' },

    /* ----- אשף קבלן הבית (ממשק). נוסח ההסכם עצמו נשאר בעברית — זה המסמך הנחתם. ----- */
    cwz_s1: { he: 'פרטי קבלן הבית', en: 'Contractor details', ru: 'Данные подрядчика', fr: 'Coordonnées de l’entrepreneur' },
    cwz_s2: { he: 'ההסכם והמסמכים', en: 'Agreement and documents', ru: 'Договор и документы', fr: 'Accord et documents' },
    cwz_s3: { he: 'הסכמות וחתימה', en: 'Consents and signature', ru: 'Согласия и подпись', fr: 'Consentements et signature' },
    cwz_s4: { he: 'סיכום והגשה', en: 'Summary and submit', ru: 'Сводка и отправка', fr: 'Récapitulatif et envoi' },
    cwz_beta: { he: 'המערכת בהרצה – נוסח ההסכם טיוטה בבדיקת עורך דין', en: 'The system is in a trial run – the agreement text is a draft under legal review', ru: 'Система работает в пробном режиме — текст договора является черновиком на юридической проверке', fr: 'Le système est en phase de rodage – le texte de l’accord est un brouillon en cours d’examen juridique' },
    cwz_back: { he: '→ הקודם', en: '← Back', ru: '← Назад', fr: '← Retour' },
    cwz_next: { he: 'הבא ←', en: 'Next →', ru: 'Далее →', fr: 'Suivant →' },
    cwz_prev_sec: { he: '→ לסעיף הקודם', en: '← Previous section', ru: '← Предыдущий раздел', fr: '← Section précédente' },
    cwz_next_sec: { he: 'לסעיף הבא ←', en: 'Next section →', ru: 'Следующий раздел →', fr: 'Section suivante →' },
    cwz_step: { he: 'שלב {n} מתוך {m} · {name}', en: 'Step {n} of {m} · {name}', ru: 'Шаг {n} из {m} · {name}', fr: 'Étape {n} sur {m} · {name}' },
    cwz_step_short: { he: 'שלב {n} מתוך {m}', en: 'Step {n} of {m}', ru: 'Шаг {n} из {m}', fr: 'Étape {n} sur {m}' },
    cwz_send: { he: 'שליחת הבקשה', en: 'Submit the request', ru: 'Отправить заявку', fr: 'Envoyer la demande' },
    cwz_h1: { he: 'פרטי קבלן הבית', en: 'Contractor details', ru: 'Данные подрядчика', fr: 'Coordonnées de l’entrepreneur' },
    cwz_lead1: { he: 'הפרטים ימולאו בסעיף 1 בהסכם ההצטרפות. את המסמכים תעלו בשלב הבא, בתוך ההסכם.', en: 'These details are filled into section 1 of the membership agreement. You will upload the documents in the next step, inside the agreement.', ru: 'Эти данные попадут в раздел 1 договора о присоединении. Документы вы загрузите на следующем шаге, внутри договора.', fr: 'Ces informations sont reportées à l’article 1 de l’accord d’adhésion. Vous téléverserez les documents à l’étape suivante, dans l’accord.' },
    cwz_type: { he: 'סוג', en: 'Type', ru: 'Тип', fr: 'Type' },
    cwz_ent_contractor: { he: 'קבלן', en: 'Contractor', ru: 'Подрядчик', fr: 'Entrepreneur' },
    cwz_ent_company: { he: 'חברה', en: 'Company', ru: 'Компания', fr: 'Société' },
    cwz_ent_professional: { he: 'בעל/ת מקצוע', en: 'Tradesperson', ru: 'Специалист', fr: 'Artisan' },
    cwz_ent_other: { he: 'אחר', en: 'Other', ru: 'Другое', fr: 'Autre' },
    cwz_ent_other_pre: { he: 'אחר: {x}', en: 'Other: {x}', ru: 'Другое: {x}', fr: 'Autre : {x}' },
    cwz_type_detail: { he: 'פירוט הסוג', en: 'Specify the type', ru: 'Уточните тип', fr: 'Précisez le type' },
    cwz_full: { he: 'שם מלא / שם החברה', en: 'Full name / company name', ru: 'Полное имя / название компании', fr: 'Nom complet / raison sociale' },
    cwz_id: { he: 'ח.פ / ע.מ / ת.ז', en: 'Company no. / VAT no. / ID', ru: '№ компании / НДС / удостоверение', fr: 'N° société / TVA / identité' },
    cwz_contact: { he: 'איש קשר', en: 'Contact person', ru: 'Контактное лицо', fr: 'Personne de contact' },
    cwz_role: { he: 'תפקיד איש הקשר', en: 'Contact person’s role', ru: 'Должность контактного лица', fr: 'Fonction de la personne de contact' },
    cwz_phone: { he: 'טלפון / נייד', en: 'Phone / mobile', ru: 'Телефон / мобильный', fr: 'Téléphone / mobile' },
    cwz_email: { he: 'דוא"ל', en: 'Email', ru: 'Эл. почта', fr: 'E-mail' },
    cwz_address: { he: 'כתובת', en: 'Address', ru: 'Адрес', fr: 'Adresse' },
    cwz_fields: { he: 'תחומי עיסוק', en: 'Fields of work', ru: 'Сферы деятельности', fr: 'Domaines d’activité' },
    cwz_regions: { he: 'אזורי פעילות', en: 'Areas of activity', ru: 'Районы работы', fr: 'Zones d’activité' },
    cwz_regions_ph: { he: 'לדוגמה: השרון, מרכז, ירושלים', en: 'e.g. Sharon, Center, Jerusalem', ru: 'например: Шарон, Центр, Иерусалим', fr: 'ex. : Sharon, Centre, Jérusalem' },
    cwz_license: { he: 'מספר רישיון / הסמכה וסיווג', en: 'License / certification number and class', ru: 'Номер лицензии / аттестации и класс', fr: 'Numéro de licence / certification et classification' },
    cwz_employees: { he: 'מספר עובדים קבועים', en: 'Number of permanent employees', ru: 'Число постоянных сотрудников', fr: 'Nombre d’employés permanents' },
    cwz_channels: { he: 'איך תרצו לקבל הודעות?', en: 'How would you like to receive messages?', ru: 'Как вы хотите получать сообщения?', fr: 'Comment souhaitez-vous recevoir les messages ?' },
    cwz_ch_email: { he: 'מייל', en: 'Email', ru: 'Почта', fr: 'E-mail' },
    cwz_ch_sms: { he: 'SMS', en: 'SMS', ru: 'SMS', fr: 'SMS' },
    cwz_ch_wa: { he: 'וואטסאפ', en: 'WhatsApp', ru: 'WhatsApp', fr: 'WhatsApp' },
    cwz_h2: { he: 'ההסכם והמסמכים', en: 'The agreement and the documents', ru: 'Договор и документы', fr: 'L’accord et les documents' },
    cwz_lead2: { he: 'פתחו את ההסכם וקראו את כל הסעיפים. בסעיף 3 (תנאי סף) מעלים ליד כל תנאי את המסמך שלו – <strong>כל 9 המסמכים חובה</strong>. הפרטים שמילאתם כבר מופיעים בהסכם. גרסה: <span dir="ltr">{ver}</span>', en: 'Open the agreement and read every section. In section 3 (threshold conditions) you upload the matching document next to each condition – <strong>all 9 documents are required</strong>. The details you entered already appear in the agreement. Version: <span dir="ltr">{ver}</span>', ru: 'Откройте договор и прочитайте все разделы. В разделе 3 (пороговые условия) рядом с каждым условием загружается его документ — <strong>все 9 документов обязательны</strong>. Введённые данные уже стоят в договоре. Версия: <span dir="ltr">{ver}</span>', fr: 'Ouvrez l’accord et lisez tous les articles. À l’article 3 (conditions de seuil), vous téléversez le document correspondant à côté de chaque condition – <strong>les 9 documents sont obligatoires</strong>. Les informations saisies figurent déjà dans l’accord. Version : <span dir="ltr">{ver}</span>' },
    cwz_open: { he: 'פתיחת ההסכם לקריאה', en: 'Open the agreement to read', ru: 'Открыть договор для чтения', fr: 'Ouvrir l’accord pour le lire' },
    cwz_open_again: { he: 'פתיחת ההסכם שוב', en: 'Open the agreement again', ru: 'Открыть договор снова', fr: 'Rouvrir l’accord' },
    cwz_read_done: { he: '✓ ההסכם נקרא במלואו וכל 9 המסמכים הועלו', en: '✓ The agreement has been read in full and all 9 documents were uploaded', ru: '✓ Договор прочитан полностью и все 9 документов загружены', fr: '✓ L’accord a été lu en entier et les 9 documents ont été téléversés' },
    cwz_read_prog: { he: '{read}הועלו {d} מתוך {dt} מסמכים', en: '{read}{d} of {dt} documents uploaded', ru: '{read}загружено {d} из {dt} документов', fr: '{read}{d} documents sur {dt} téléversés' },
    cwz_read_some: { he: 'נקראו {n} מתוך {all} סעיפים · ', en: '{n} of {all} sections read · ', ru: 'прочитано {n} из {all} разделов · ', fr: '{n} articles sur {all} lus · ' },
    cwz_read_none: { he: 'טרם נקרא · ', en: 'Not read yet · ', ru: 'ещё не прочитан · ', fr: 'Pas encore lu · ' },
    cwz_meets: { he: 'עומד/ת בתנאי', en: 'I meet this condition', ru: 'Соответствую условию', fr: 'Je remplis cette condition' },
    cwz_drop: { he: 'גררו לכאן קובץ או לחצו לבחירה', en: 'Drag a file here or click to choose', ru: 'Перетащите файл сюда или нажмите, чтобы выбрать', fr: 'Glissez un fichier ici ou cliquez pour choisir' },
    cwz_drop_types: { he: '<bdi dir="ltr">PDF / JPG / PNG</bdi> · עד <bdi dir="ltr">5MB</bdi>', en: '<bdi dir="ltr">PDF / JPG / PNG</bdi> · up to <bdi dir="ltr">5MB</bdi>', ru: '<bdi dir="ltr">PDF / JPG / PNG</bdi> · до <bdi dir="ltr">5 МБ</bdi>', fr: '<bdi dir="ltr">PDF / JPG / PNG</bdi> · <bdi dir="ltr">5 Mo</bdi> max.' },
    cwz_file_big: { he: 'הקובץ גדול מ-5MB', en: 'The file is larger than 5MB', ru: 'Файл больше 5 МБ', fr: 'Le fichier dépasse 5 Mo' },
    cwz_file_type: { he: 'ניתן להעלות קבצי PDF, JPG או PNG בלבד', en: 'Only PDF, JPG or PNG files can be uploaded', ru: 'Можно загрузить только PDF, JPG или PNG', fr: 'Seuls les fichiers PDF, JPG ou PNG sont acceptés' },
    cwz_agr_title: { he: 'הסכם הצטרפות – קבלן בית', en: 'Membership agreement – home contractor', ru: 'Договор о присоединении — подрядчик GAD', fr: 'Accord d’adhésion – entrepreneur partenaire' },
    cwz_agr_note: { he: 'הנוסח המחייב של ההסכם הוא בעברית.', en: 'The binding wording of the agreement is in Hebrew.', ru: 'Обязательный текст договора — на иврите.', fr: 'Le texte qui fait foi de l’accord est en hébreu.' },
    cwz_toc: { he: 'סעיפי ההסכם', en: 'Agreement sections', ru: 'Разделы договора', fr: 'Articles de l’accord' },
    cwz_done_read: { he: 'סיימתי לקרוא', en: 'I have finished reading', ru: 'Я закончил чтение', fr: 'J’ai fini de lire' },
    cwz_read_count: { he: 'קראת {n} מתוך {m} סעיפים', en: 'You have read {n} of {m} sections', ru: 'Прочитано {n} из {m} разделов', fr: 'Vous avez lu {n} articles sur {m}' },
    cwz_read_docs: { he: ' · הועלו {d} מתוך {dt} מסמכים', en: ' · {d} of {dt} documents uploaded', ru: ' · загружено {d} из {dt} документов', fr: ' · {d} documents sur {dt} téléversés' },
    cwz_toc_read: { he: ' – נקרא', en: ' – read', ru: ' – прочитано', fr: ' – lu' },
    cwz_toc_unread: { he: ' – טרם נקרא', en: ' – not read yet', ru: ' – ещё не прочитано', fr: ' – pas encore lu' },
    cwz_unread_left: { he: 'יש לקרוא את כל הסעיפים – נותרו {n} סעיפים שטרם נקראו', en: 'Please read every section – {n} sections are still unread', ru: 'Нужно прочитать все разделы — осталось {n} непрочитанных', fr: 'Veuillez lire tous les articles – il en reste {n} non lus' },
    cwz_h3: { he: 'הסכמות וחתימה', en: 'Consents and signature', ru: 'Согласия и подпись', fr: 'Consentements et signature' },
    cwz_city: { he: 'העיר שבה נחתם ההסכם', en: 'City where the agreement is signed', ru: 'Город подписания договора', fr: 'Ville de signature de l’accord' },
    cwz_date: { he: 'תאריך', en: 'Date', ru: 'Дата', fr: 'Date' },
    cwz_date_line: { he: 'תאריך: {d}', en: 'Date: {d}', ru: 'Дата: {d}', fr: 'Date : {d}' },
    cwz_signer: { he: 'שם החותם', en: 'Signatory’s name', ru: 'Имя подписанта', fr: 'Nom du signataire' },
    cwz_signer_role: { he: 'תפקיד החותם', en: 'Signatory’s role', ru: 'Должность подписанта', fr: 'Fonction du signataire' },
    cwz_sig: { he: 'חתימה (באצבע או בעכבר)', en: 'Signature (finger or mouse)', ru: 'Подпись (пальцем или мышью)', fr: 'Signature (au doigt ou à la souris)' },
    cwz_clear: { he: 'ניקוי', en: 'Clear', ru: 'Очистить', fr: 'Effacer' },
    cwz_c_read: { he: 'קראתי את ההסכם ואני מסכים/ה לכל תנאיו', en: 'I have read the agreement and I agree to all of its terms', ru: 'Я прочитал(а) договор и согласен(на) со всеми его условиями', fr: 'J’ai lu l’accord et j’en accepte toutes les conditions' },
    cwz_c_fee: { he: 'ידוע לי כי לאחר הגשת הבקשה יחויב תשלום חודשי ראשון בגין הליך הבדיקה, וכי אם הבקשה תידחה לא אחויב בתשלומים נוספים', en: 'I understand that after I submit the request a first monthly payment will be charged for the review process, and that if the request is declined I will not be charged any further payments', ru: 'Мне известно, что после подачи заявки будет списан первый месячный платёж за процедуру проверки и что при отказе дальнейшие платежи с меня не возьмут', fr: 'Je sais qu’après l’envoi de la demande un premier paiement mensuel sera prélevé pour la procédure d’examen, et que si la demande est refusée je ne serai plus prélevé' },
    cwz_c_annual: { he: 'ידוע לי כי המנוי שנתי ואינו ניתן לביטול לאחר אישור ההצטרפות', en: 'I understand that the membership is annual and cannot be cancelled after the join request is approved', ru: 'Мне известно, что подписка годовая и не подлежит отмене после одобрения вступления', fr: 'Je sais que l’abonnement est annuel et qu’il ne peut pas être annulé une fois l’adhésion approuvée' },
    cwz_c_conf: { he: 'אני מתחייב/ת לשמירת סודיות ולאי-פנייה ללקוחות החברה במשך 36 חודשים מתום ההתקשרות', en: 'I undertake to keep confidentiality and not to approach the company’s clients for 36 months after the engagement ends', ru: 'Я обязуюсь соблюдать конфиденциальность и не обращаться к клиентам компании в течение 36 месяцев после окончания сотрудничества', fr: 'Je m’engage à la confidentialité et à ne pas démarcher les clients de la société pendant 36 mois après la fin de la relation' },
    cwz_c_privacy: { he: 'אני מסכים/ה ל<a href="privacy.html" target="_blank" rel="noopener">מדיניות הפרטיות</a>', en: 'I agree to the <a href="privacy.html" target="_blank" rel="noopener">privacy policy</a>', ru: 'Я согласен(на) с <a href="privacy.html" target="_blank" rel="noopener">политикой конфиденциальности</a>', fr: 'J’accepte la <a href="privacy.html" target="_blank" rel="noopener">politique de confidentialité</a>' },
    cwz_h4: { he: 'סיכום והגשה', en: 'Summary and submission', ru: 'Сводка и отправка', fr: 'Récapitulatif et envoi' },
    cwz_edit: { he: 'עריכה', en: 'Edit', ru: 'Изменить', fr: 'Modifier' },
    cwz_sum_details: { he: 'הפרטים', en: 'Details', ru: 'Данные', fr: 'Informations' },
    cwz_sum_docs: { he: 'המסמכים', en: 'Documents', ru: 'Документы', fr: 'Documents' },
    cwz_sum_sign: { he: 'ההסכם והחתימה', en: 'Agreement and signature', ru: 'Договор и подпись', fr: 'Accord et signature' },
    cwz_phone_s: { he: 'טלפון', en: 'Phone', ru: 'Телефон', fr: 'Téléphone' },
    cwz_license_s: { he: 'רישיון / הסמכה', en: 'License / certification', ru: 'Лицензия / аттестация', fr: 'Licence / certification' },
    cwz_emp_s: { he: 'עובדים קבועים', en: 'Permanent employees', ru: 'Постоянные сотрудники', fr: 'Employés permanents' },
    cwz_ch_s: { he: 'הודעות בערוץ', en: 'Messages via', ru: 'Сообщения через', fr: 'Messages via' },
    cwz_missing: { he: '(לא צורף)', en: '(not attached)', ru: '(не приложен)', fr: '(non joint)' },
    cwz_ver: { he: 'גרסת ההסכם', en: 'Agreement version', ru: 'Версия договора', fr: 'Version de l’accord' },
    cwz_signed_in: { he: 'נחתם ב-', en: 'Signed in', ru: 'Подписан в', fr: 'Signé à' },
    cwz_signer_s: { he: 'החותם', en: 'Signatory', ru: 'Подписант', fr: 'Signataire' },
    cwz_sig_s: { he: 'חתימה', en: 'Signature', ru: 'Подпись', fr: 'Signature' },
    cwz_sig_alt: { he: 'החתימה שלכם', en: 'Your signature', ru: 'Ваша подпись', fr: 'Votre signature' },
    cwz_fee: { he: 'דמי בדיקה וקליטה (חודש ראשון): {fee}', en: 'Review and onboarding fee (first month): {fee}', ru: 'Плата за проверку и приём (первый месяц): {fee}', fr: 'Frais d’examen et d’accueil (premier mois) : {fee}' },
    cwz_fee_later: { he: 'יעודכן בהמשך', en: 'To be set later', ru: 'Будет указано позже', fr: 'Sera précisé ultérieurement' },
    cwz_paynote: { he: 'פרטי התשלום יוזנו בעמוד תשלום מאובטח של חברת הסליקה', en: 'Payment details will be entered on the secure payment page of the clearing company', ru: 'Платёжные данные вводятся на защищённой странице платёжной компании', fr: 'Les informations de paiement seront saisies sur la page de paiement sécurisée de la société de recouvrement' },
    cwz_up_n: { he: 'מעלה מסמך {n} מתוך {m}…', en: 'Uploading document {n} of {m}…', ru: 'Загрузка документа {n} из {m}…', fr: 'Téléversement du document {n} sur {m}…' },
    cwz_sending: { he: 'שולח את הבקשה ויוצר את ההסכם החתום…', en: 'Sending the request and creating the signed agreement…', ru: 'Отправляем заявку и создаём подписанный договор…', fr: 'Envoi de la demande et création de l’accord signé…' },
    cwz_ok: { he: 'נרשמת ✓', en: 'You are registered ✓', ru: 'Вы зарегистрированы ✓', fr: 'Vous êtes inscrit ✓' },
    cwz_ok_msg: { he: 'הבקשה התקבלה. נבדוק את המסמכים ונעדכן אתכם בערוץ שבחרתם.', en: 'The request was received. We will review the documents and update you on the channel you chose.', ru: 'Заявка получена. Мы проверим документы и сообщим вам по выбранному каналу.', fr: 'La demande a été reçue. Nous examinerons les documents et vous informerons sur le canal choisi.' },
    cwz_pdf: { he: 'הורדת טופס ההרשמה החתום (PDF)', en: 'Download the signed registration form (PDF)', ru: 'Скачать подписанную форму регистрации (PDF)', fr: 'Télécharger le formulaire d’inscription signé (PDF)' },
    cwz_pdf_hint: { he: 'הקישור תקף כרבע שעה. אם בחרתם במייל — העותק נשלח גם אליו.', en: 'The link is valid for about fifteen minutes. If you chose email, a copy was sent there as well.', ru: 'Ссылка действует около пятнадцати минут. Если вы выбрали почту, копия отправлена и туда.', fr: 'Le lien est valable environ un quart d’heure. Si vous avez choisi l’e-mail, une copie y a aussi été envoyée.' },
    cwz_restored: { he: 'שחזרנו את הפרטים שמילאתם. את המסמכים והחתימה יש לצרף מחדש.', en: 'We restored the details you filled in. Please attach the documents and the signature again.', ru: 'Мы восстановили введённые данные. Документы и подпись нужно приложить заново.', fr: 'Nous avons restauré les informations saisies. Veuillez joindre à nouveau les documents et la signature.' },
    cwz_err_type: { he: 'יש לבחור סוג: קבלן, חברה, בעל/ת מקצוע או אחר', en: 'Please choose a type: contractor, company, tradesperson or other', ru: 'Выберите тип: подрядчик, компания, специалист или другое', fr: 'Veuillez choisir un type : entrepreneur, société, artisan ou autre' },
    cwz_err_type2: { he: 'יש לפרט את הסוג', en: 'Please specify the type', ru: 'Уточните тип', fr: 'Veuillez préciser le type' },
    cwz_err_name: { he: 'יש למלא שם מלא / שם החברה', en: 'Please enter a full name / company name', ru: 'Укажите полное имя / название компании', fr: 'Veuillez indiquer le nom complet / la raison sociale' },
    cwz_err_id: { he: 'יש למלא ח.פ / ע.מ / ת.ז', en: 'Please enter a company no. / VAT no. / ID', ru: 'Укажите № компании / НДС / удостоверения', fr: 'Veuillez indiquer le n° de société / TVA / identité' },
    cwz_err_id9: { he: 'ח.פ / ע.מ חייב להכיל 9 ספרות', en: 'A company / VAT number must contain 9 digits', ru: 'Номер компании / НДС должен содержать 9 цифр', fr: 'Le numéro de société / TVA doit contenir 9 chiffres' },
    cwz_err_idlen: { he: 'מספר זיהוי חייב להכיל עד 9 ספרות', en: 'An ID number must contain up to 9 digits', ru: 'Номер должен содержать не более 9 цифр', fr: 'Le numéro d’identité doit contenir au plus 9 chiffres' },
    cwz_err_idbad: { he: 'מספר ח.פ / ע.מ / ת.ז לא תקין – בדקו את הספרות', en: 'The company no. / VAT no. / ID is not valid – check the digits', ru: 'Номер компании / НДС / удостоверения неверен — проверьте цифры', fr: 'Le n° de société / TVA / identité n’est pas valide – vérifiez les chiffres' },
    cwz_err_contact: { he: 'יש למלא את שם איש הקשר', en: 'Please enter the contact person’s name', ru: 'Укажите имя контактного лица', fr: 'Veuillez indiquer le nom de la personne de contact' },
    cwz_err_address: { he: 'יש למלא כתובת', en: 'Please enter an address', ru: 'Укажите адрес', fr: 'Veuillez indiquer une adresse' },
    cwz_err_fields: { he: 'יש לבחור לפחות תחום עיסוק אחד (עד 3, או "קבלן כללי")', en: 'Please choose at least one field of work (up to 3, or “General contractor”)', ru: 'Выберите хотя бы одну сферу (до 3) или «Генеральный подрядчик»', fr: 'Veuillez choisir au moins un domaine (jusqu’à 3, ou « Entrepreneur général »)' },
    cwz_err_regions: { he: 'יש למלא אזורי פעילות', en: 'Please enter the areas of activity', ru: 'Укажите районы работы', fr: 'Veuillez indiquer les zones d’activité' },
    cwz_err_license: { he: 'יש למלא מספר רישיון / הסמכה וסיווג', en: 'Please enter the license / certification number and class', ru: 'Укажите номер лицензии / аттестации и класс', fr: 'Veuillez indiquer le numéro de licence / certification et la classification' },
    cwz_err_emp: { he: 'יש למלא מספר עובדים קבועים', en: 'Please enter the number of permanent employees', ru: 'Укажите число постоянных сотрудников', fr: 'Veuillez indiquer le nombre d’employés permanents' },
    cwz_err_emp2: { he: 'יש להזין מספר עובדים (מספר שלם)', en: 'Please enter a whole number of employees', ru: 'Введите целое число сотрудников', fr: 'Veuillez saisir un nombre entier d’employés' },
    cwz_err_ch: { he: 'יש לבחור לפחות דרך אחת לקבלת הודעות: מייל, SMS או וואטסאפ', en: 'Please choose at least one way to receive messages: email, SMS or WhatsApp', ru: 'Выберите хотя бы один способ получения сообщений: почта, SMS или WhatsApp', fr: 'Veuillez choisir au moins un moyen de recevoir les messages : e-mail, SMS ou WhatsApp' },
    cwz_err_ch_s: { he: 'יש לבחור לפחות דרך אחת לקבלת הודעות', en: 'Please choose at least one way to receive messages', ru: 'Выберите хотя бы один способ получения сообщений', fr: 'Veuillez choisir au moins un moyen de recevoir les messages' },
    cwz_err_read: { he: 'יש לפתוח את ההסכם, לקרוא את כל הסעיפים ולהעלות את כל 9 המסמכים', en: 'Please open the agreement, read every section and upload all 9 documents', ru: 'Откройте договор, прочитайте все разделы и загрузите все 9 документов', fr: 'Veuillez ouvrir l’accord, lire tous les articles et téléverser les 9 documents' },
    cwz_err_city: { he: 'יש למלא את העיר שבה נחתם ההסכם', en: 'Please enter the city where the agreement is signed', ru: 'Укажите город подписания договора', fr: 'Veuillez indiquer la ville de signature de l’accord' },
    cwz_err_signer: { he: 'יש למלא את שם החותם', en: 'Please enter the signatory’s name', ru: 'Укажите имя подписанта', fr: 'Veuillez indiquer le nom du signataire' },
    cwz_err_consent: { he: 'יש לסמן את תיבת ההסכמה', en: 'Please tick the consent box', ru: 'Отметьте поле согласия', fr: 'Veuillez cocher la case de consentement' },
    cwz_err_consents: { he: 'יש לסמן את כל תיבות ההסכמה', en: 'Please tick every consent box', ru: 'Отметьте все поля согласия', fr: 'Veuillez cocher toutes les cases de consentement' },
    cwz_err_sig: { he: 'יש לחתום לפני המשך', en: 'Please sign before continuing', ru: 'Подпишите, прежде чем продолжить', fr: 'Veuillez signer avant de continuer' },
    cwz_err_sig2: { he: 'החתימה לא נקלטה – יש לחתום שוב', en: 'The signature was not captured – please sign again', ru: 'Подпись не сохранилась — подпишите ещё раз', fr: 'La signature n’a pas été enregistrée – veuillez signer à nouveau' },
    cwz_err_meets: { he: 'יש לסמן "עומד/ת בתנאי" ב: {name}', en: 'Please tick “I meet this condition” for: {name}', ru: 'Отметьте «Соответствую условию» для: {name}', fr: 'Veuillez cocher « Je remplis cette condition » pour : {name}' },
    cwz_err_upload: { he: 'יש להעלות את כל המסמכים לפני החתימה – חסר: {name}', en: 'Please upload every document before signing – missing: {name}', ru: 'Загрузите все документы до подписания — не хватает: {name}', fr: 'Veuillez téléverser tous les documents avant de signer – manquant : {name}' },
    cwz_err_field: { he: 'יש לבדוק את השדה הזה', en: 'Please check this field', ru: 'Проверьте это поле', fr: 'Veuillez vérifier ce champ' },
    cwz_err_marked: { he: 'הבקשה לא נשלחה – יש לתקן את השדה המסומן', en: 'The request was not sent – please correct the marked field', ru: 'Заявка не отправлена — исправьте отмеченное поле', fr: 'La demande n’a pas été envoyée – veuillez corriger le champ signalé' },
    cwz_err_up_one: { he: 'לא הצלחנו להעלות את אחד המסמכים', en: 'We could not upload one of the documents', ru: 'Не удалось загрузить один из документов', fr: 'Nous n’avons pas pu téléverser l’un des documents' },
    cwz_err_up_fail: { he: 'העלאת הקובץ נכשלה – נסו שוב', en: 'The upload failed – please try again', ru: 'Загрузка не удалась — попробуйте ещё раз', fr: 'Le téléversement a échoué – veuillez réessayer' },
    cwz_err_again: { he: 'הבקשה כבר התקבלה. לבקשה חדשה – רעננו את העמוד.', en: 'This request was already received. For a new request, refresh the page.', ru: 'Эта заявка уже получена. Для новой обновите страницу.', fr: 'Cette demande a déjà été reçue. Pour une nouvelle demande, actualisez la page.' },
    cwz_err_rate: { he: 'נשלחו יותר מדי בקשות. יש לנסות שוב בעוד כמה דקות.', en: 'Too many requests were sent. Please try again in a few minutes.', ru: 'Отправлено слишком много заявок. Попробуйте снова через несколько минут.', fr: 'Trop de demandes ont été envoyées. Veuillez réessayer dans quelques minutes.' },
    cwz_err_ver: { he: 'נוסח ההסכם עודכן. יש לרענן את העמוד ולקרוא את הנוסח החדש.', en: 'The agreement text was updated. Please refresh the page and read the new wording.', ru: 'Текст договора обновлён. Обновите страницу и прочитайте новую редакцию.', fr: 'Le texte de l’accord a été mis à jour. Veuillez actualiser la page et lire la nouvelle rédaction.' },
    cwz_err_net: { he: 'אין חיבור לאינטרנט. בדקו את החיבור ונסו שוב.', en: 'There is no internet connection. Check the connection and try again.', ru: 'Нет соединения с интернетом. Проверьте связь и попробуйте снова.', fr: 'Pas de connexion internet. Vérifiez la connexion et réessayez.' },
    cwz_err_one_type: { he: 'אחד הקבצים אינו PDF, JPG או PNG.', en: 'One of the files is not a PDF, JPG or PNG.', ru: 'Один из файлов не PDF, JPG или PNG.', fr: 'L’un des fichiers n’est pas un PDF, JPG ou PNG.' },
    cwz_err_one_size: { he: 'אחד הקבצים גדול מ-5MB.', en: 'One of the files is larger than 5MB.', ru: 'Один из файлов больше 5 МБ.', fr: 'L’un des fichiers dépasse 5 Mo.' },
    cwz_err_send: { he: 'לא הצלחנו לשלוח את הבקשה. נסו שוב בעוד רגע, ואם זה חוזר – צרו קשר עם שירות הלקוחות.', en: 'We could not send the request. Try again in a moment, and if it keeps happening, contact customer service.', ru: 'Не удалось отправить заявку. Попробуйте ещё раз через минуту, а если повторится — свяжитесь со службой клиентов.', fr: 'Nous n’avons pas pu envoyer la demande. Réessayez dans un instant et, si cela se reproduit, contactez le service client.' },
    cwz_doc_license: { he: 'רישיון קבלן / תעודת הסמכה מקצועית', en: 'Contractor license / professional certificate', ru: 'Лицензия подрядчика / профессиональный сертификат', fr: 'Licence d’entrepreneur / certificat professionnel' },
    cwz_doct_license: { he: 'רישיון קבלן רשום בתוקף ו/או תעודת הסמכה מקצועית מוכרת בתחום', en: 'A valid registered contractor license and/or a recognized professional certificate in the field', ru: 'Действующая лицензия зарегистрированного подрядчика и/или признанный профессиональный сертификат по специальности', fr: 'Une licence d’entrepreneur enregistré en cours de validité et/ou un certificat professionnel reconnu dans le domaine' },
    cwz_doc_projects: { he: 'רשימת פרויקטים (ניסיון מוכח)', en: 'Project list (proven experience)', ru: 'Список проектов (подтверждённый опыт)', fr: 'Liste de projets (expérience avérée)' },
    cwz_doct_projects: { he: 'רשימת פרויקטים שבוצעו – שם הפרויקט, מזמין, היקף ושנת ביצוע', en: 'A list of completed projects – project name, client, scope and year', ru: 'Список выполненных проектов — название, заказчик, объём и год', fr: 'Une liste des projets réalisés – nom du projet, maître d’ouvrage, ampleur et année' },
    cwz_doc_company: { he: 'פרופיל חברה / יכולת ביצוע במכרזים משולבים', en: 'Company profile / ability to perform combined tenders', ru: 'Профиль компании / способность выполнять комплексные тендеры', fr: 'Profil de société / capacité à réaliser des appels d’offres combinés' },
    cwz_doct_company: { he: 'יכולת ביצוע והשתתפות במכרזים משולבים (מספר תחומים / שותפים בפרויקט אחד)', en: 'Ability to carry out and take part in combined tenders (several fields / partners in one project)', ru: 'Способность выполнять комплексные тендеры и участвовать в них (несколько сфер / партнёров в одном проекте)', fr: 'Capacité à réaliser et à participer à des appels d’offres combinés (plusieurs domaines / partenaires sur un même projet)' },
    cwz_doc_finance: { he: 'אישור יכולת פיננסית (רו"ח / בנק)', en: 'Proof of financial capacity (accountant / bank)', ru: 'Подтверждение финансовой состоятельности (бухгалтер / банк)', fr: 'Attestation de capacité financière (expert-comptable / banque)' },
    cwz_doct_finance: { he: 'אישור רו"ח / דוחות כספיים / אישור בנקאי', en: 'Accountant’s letter / financial statements / bank letter', ru: 'Справка бухгалтера / финансовая отчётность / банковское подтверждение', fr: 'Attestation d’expert-comptable / états financiers / attestation bancaire' },
    cwz_doc_recommendations: { he: 'מכתבי המלצה', en: 'Letters of recommendation', ru: 'Рекомендательные письма', fr: 'Lettres de recommandation' },
    cwz_doct_recommendations: { he: 'המלצות בכתב מלקוחות / מזמינים, כולל פרטי קשר', en: 'Written recommendations from clients, including contact details', ru: 'Письменные рекомендации от заказчиков, с контактами', fr: 'Recommandations écrites de clients / maîtres d’ouvrage, avec coordonnées' },
    cwz_doc_insurance: { he: 'אישור קיום ביטוחים', en: 'Proof of insurance', ru: 'Подтверждение страхования', fr: 'Attestation d’assurance' },
    cwz_doct_insurance: { he: 'ביטוח בתוקף – צד ג\', חבות מעבידים ואחריות מקצועית', en: 'Insurance in force – third party, employer’s liability and professional indemnity', ru: 'Действующее страхование — ответственность перед третьими лицами, работодателей и профессиональная', fr: 'Assurance en cours – responsabilité civile, responsabilité de l’employeur et responsabilité professionnelle' },
    cwz_doc_integrity: { he: 'תעודת יושר', en: 'Certificate of good conduct', ru: 'Справка о несудимости', fr: 'Extrait de casier judiciaire' },
    cwz_doct_integrity: { he: 'אישור היעדר רישום פלילי (לפי הדין החל)', en: 'Confirmation of no criminal record (under the applicable law)', ru: 'Справка об отсутствии судимости (по применимому праву)', fr: 'Attestation d’absence de casier judiciaire (selon le droit applicable)' },
    cwz_doc_tax: { he: 'אישור ניהול ספרים + ניכוי מס במקור', en: 'Bookkeeping approval + tax withholding', ru: 'Справка о ведении книг + удержание налога у источника', fr: 'Attestation de tenue de livres + retenue à la source' },
    cwz_doct_tax: { he: 'אישור ניהול ספרים ואישור ניכוי מס במקור בתוקף', en: 'A valid bookkeeping approval and withholding-tax approval', ru: 'Действующие справки о ведении книг и об удержании налога у источника', fr: 'Attestation de tenue de livres et attestation de retenue à la source en cours de validité' },
    cwz_doc_incorporation: { he: 'תעודת עוסק מורשה / תעודת התאגדות', en: 'Licensed-dealer certificate / certificate of incorporation', ru: 'Свидетельство лицензированного предпринимателя / свидетельство о регистрации', fr: 'Certificat d’exploitant agréé / certificat de constitution' },
    cwz_doct_incorporation: { he: 'תעודת עוסק מורשה, או תעודת התאגדות לחברה', en: 'A licensed-dealer certificate, or a certificate of incorporation for a company', ru: 'Свидетельство лицензированного предпринимателя или свидетельство о регистрации компании', fr: 'Un certificat d’exploitant agréé, ou un certificat de constitution pour une société' },
    cwz_doc_fallback: { he: 'מסמך', en: 'document', ru: 'документ', fr: 'document' }
  };

  /* כיתובי תמונות תיאוריים (שאינם "שם - תמונה N") */
  var PHOTO_ALT = {
    'מדרגות כניסה לגן האירועים ואבני סלע - מלון נווה אילן': { en: 'Event-garden entrance steps and boulder stones — Neve Ilan Hotel', ru: 'Ступени входа в сад торжеств и валуны — отель Неве-Илан', fr: 'Marches d’entrée du jardin de réception et blocs de pierre — hôtel Neve Ilan' },
    'שביל בטון ועמודי תאורה - מלון נווה אילן': { en: 'Concrete path and lighting columns — Neve Ilan Hotel', ru: 'Бетонная дорожка и столбы освещения — отель Неве-Илан', fr: 'Allée en béton et mâts d’éclairage — hôtel Neve Ilan' },
    'שבילים ופיתוח נוף בין מבני המלון - מלון נווה אילן': { en: 'Paths and landscaping between the hotel buildings — Neve Ilan Hotel', ru: 'Дорожки и благоустройство между корпусами отеля Неве-Илан', fr: 'Allées et aménagement paysager entre les bâtiments de l’hôtel Neve Ilan' },
    'חזית חנות Sweet Home ברחוב סוקולוב 57, רמת השרון': { en: 'Sweet Home storefront, 57 Sokolov Street, Ramat Hasharon', ru: 'Фасад магазина Sweet Home, улица Соколов 57, Рамат-ха-Шарон', fr: 'Façade de la boutique Sweet Home, 57 rue Sokolov, Ramat Hasharon' },
    'חנות Sweet Home - עיצוב פנים, מבט מלמעלה': { en: 'Sweet Home store — interior design, view from above', ru: 'Магазин Sweet Home — дизайн интерьера, вид сверху', fr: 'Boutique Sweet Home — design intérieur, vue du dessus' },
    'חנות Sweet Home - מדפים ותצוגה, מבט מלמעלה': { en: 'Sweet Home store — shelves and display, view from above', ru: 'Магазин Sweet Home — полки и витрина, вид сверху', fr: 'Boutique Sweet Home — étagères et présentation, vue du dessus' },
    'בניין מגדל העיר ירושלים': { en: 'Jerusalem City Tower building', ru: 'Здание «Башня города», Иерусалим', fr: 'Immeuble Tour de la Ville, Jérusalem' },
    'בית ש"י עגנון בירושלים לאחר עבודות שיקום, שימור ואיטום': { en: 'S.Y. Agnon House in Jerusalem after restoration, preservation and waterproofing', ru: 'Дом Ш.Й. Агнона в Иерусалиме после реставрации, консервации и гидроизоляции', fr: 'Maison S.Y. Agnon à Jérusalem après restauration, conservation et étanchéité' },
    'בית ש"י עגנון - מבט על הבניין לאחר השיקום': { en: 'S.Y. Agnon House — the building after restoration', ru: 'Дом Ш.Й. Агнона — здание после реставрации', fr: 'Maison S.Y. Agnon — le bâtiment après restauration' },
    'בית ש"י עגנון - חזית הבניין והגדר': { en: 'S.Y. Agnon House — building façade and fence', ru: 'Дом Ш.Й. Агнона — фасад здания и ограда', fr: 'Maison S.Y. Agnon — façade du bâtiment et clôture' },
    'בית ש"י עגנון - הכניסה מהרחוב': { en: 'S.Y. Agnon House — entrance from the street', ru: 'Дом Ш.Й. Агнона — вход со стороны улицы', fr: 'Maison S.Y. Agnon — entrée depuis la rue' }
  };

  window.GAD_T = T;   // לשימוש חלון הפרויקט (script.js)

  var STORAGE_KEY = 'gad_lang';

  function gmLang() { return document.documentElement.getAttribute('lang') || 'he'; }
  function gmT(key, fallback) {
    var entry = T[key];
    var lang = gmLang();
    if (entry && entry[lang] != null) { return entry[lang]; }
    return fallback == null ? '' : fallback;
  }
  function gmFill(key, map, fallback) {
    return gmT(key, fallback).replace(/\{(\w+)\}/g, function (_, k) { return map && map[k] != null ? map[k] : ''; });
  }
  // "שם - תמונה 3" → השם המתורגם + photo 3. כיתוב תיאורי — מתוך PHOTO_ALT.
  function gmPhotoCaption(alt, translatedName) {
    var lang = gmLang();
    if (!alt || lang === 'he') { return alt || ''; }
    var row = PHOTO_ALT[alt];
    if (row && row[lang]) { return row[lang]; }
    var m = / - תמונה (\d+)$/.exec(alt);
    if (m) {
      var name = translatedName || alt.slice(0, m.index);
      return name + ' — ' + gmT('photo_word', 'photo') + ' ' + m[1];
    }
    return translatedName && alt.indexOf(translatedName) === -1 ? alt : alt;
  }
  window.gmLang = gmLang;
  window.gmT = gmT;
  window.gmFill = gmFill;
  window.gmPhotoCaption = gmPhotoCaption;

  function applyLanguage(lang) {
    if (!NATIVE[lang]) { lang = 'he'; }

    var html = document.documentElement;
    html.setAttribute('lang', lang);
    html.setAttribute('dir', DIR[lang]);
    var titleKey = html.getAttribute('data-title-key');
    var pageTitle = titleKey && T[titleKey] && T[titleKey][lang];
    // עמודים נפרדים (data-title-brand): "<שם העמוד> | GAD MIVNIM" בכל שפה
    if (pageTitle && html.hasAttribute('data-title-brand')) { pageTitle = pageTitle.replace(/<[^>]+>/g, '') + ' | GAD MIVNIM'; }
    document.title = pageTitle || DOC_TITLE[lang] || DOC_TITLE.he;
    if (window.GAD_PAGE_TITLE) { document.title = window.GAD_PAGE_TITLE; }

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var entry = T[el.getAttribute('data-i18n')];
      if (entry && entry[lang] != null) {
        // רווח קשיח לפני "!" — שהסימן לא יישבר לשורה נפרדת במסך צר
        el.innerHTML = entry[lang].replace(/ !/g, ' !');
      }
    });

    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) {
      var entry = T[el.getAttribute('data-i18n-ph')];
      if (entry && entry[lang] != null) { el.setAttribute('placeholder', entry[lang]); }
    });

    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      var entry = T[el.getAttribute('data-i18n-aria')];
      if (entry && entry[lang] != null) { el.setAttribute('aria-label', entry[lang].replace(/<[^>]+>/g, '')); }
    });

    document.querySelectorAll('[data-i18n-alt]').forEach(function (el) {
      var entry = T[el.getAttribute('data-i18n-alt')];
      if (entry && entry[lang] != null) { el.setAttribute('alt', entry[lang].replace(/<[^>]+>/g, '')); }
    });

    // תמונה ליד כותרת מתורגמת: הטקסט החלופי = הכותרת (לא כיתוב עברי מהמסד)
    document.querySelectorAll('.gm-item, .pt-item').forEach(function (card) {
      var img = card.querySelector('img');
      var title = card.querySelector('.gm-title[data-i18n], strong[data-i18n], [data-i18n].gm-title');
      if (img && title && title.textContent.trim()) { img.alt = title.textContent.trim(); }
    });

    var label = document.getElementById('langLabel');
    if (label) { label.textContent = NATIVE[lang]; }
    var flag = document.getElementById('langFlag');
    if (flag) { flag.className = 'flag flag-' + lang; }
    document.querySelectorAll('#langMenu [data-lang]').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-lang') === lang);
    });

    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
  }

  window.setLanguage = applyLanguage;

  document.addEventListener('DOMContentLoaded', function () {
    var saved = 'he';
    try { saved = localStorage.getItem(STORAGE_KEY) || 'he'; } catch (e) {}
    applyLanguage(saved);

    var switchEl = document.getElementById('langSwitch');
    var btn      = document.getElementById('langBtn');
    var menu     = document.getElementById('langMenu');

    function openMenu()  { menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); }
    function closeMenu() { menu.hidden = true;  btn.setAttribute('aria-expanded', 'false'); }

    if (btn && menu) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (menu.hidden) { openMenu(); } else { closeMenu(); }
      });

      menu.querySelectorAll('[data-lang]').forEach(function (opt) {
        opt.addEventListener('click', function () {
          applyLanguage(opt.getAttribute('data-lang'));
          closeMenu();
        });
      });

      document.addEventListener('click', function (e) {
        if (!switchEl.contains(e.target)) { closeMenu(); }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { closeMenu(); }
      });
    }
  });

})();
