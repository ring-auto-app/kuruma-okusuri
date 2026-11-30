const CACHE_NAME = "car-nappy-v638";
const OFFLINE_URL = "./offline.html";

const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./splash.html",
  "./offline.html",
  "./login.html",
  "./factory_home.html",
  "./dealer_home.html",
  "./user_home.html",
  "./maintenance_input.html",
  "./factory_input.html",
  "./dealer_input.html",
  "./car_add.html",
  "./vehicle_info.html",
  "./history.html",
  "./daily_history.html",
  "./inspection_biz.html",
  "./inspection_user.html",
  "./user_inspection_history.html",
  "./vehicles.html",
  "./factory_edit_list.html",
  "./factory_history.html",
  "./user_history.html",
  "./rental_fleet.html",
  "./rental-fleet.v61.js",
  "./rental-fleet.css",
  "./fleet_check_sheet.html",
  "./fleet-check-sheet.js",
  "./fleet-check-sheet.css",
  "./fleet-check-sheet-pdf.js",
  "./vendor/pdf-lib.min.js",
  "./car-add-date.js",
  "./common.css",
  "./app.js",
  "./theme.js",
  "./ring-media-import.js",
  "./gemini-ocr.js",
  "./gemini-invoice-ocr.js",
  "./ring-media-import.js?v=20261114-v39",
  "./gemini-invoice-ocr.js?v=20261114-v39",
  "./vendor/pdfjs/pdf.min.mjs",
  "./vendor/pdfjs/pdf.worker.min.mjs",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./owner-platform.js",
  "./owner-platform-ui.js",
  "./vendor/qr/qrcode.js",
  "./admin_dashboard.html",
  "./biz_register.html",
  "./change_password.html",
  "./contact.html",
  "./daily_history_detail.html",
  "./dealer_admin.html",
  "./dealer_info.html",
  "./demo_preview.html",
  "./detail.html",
  "./factory_admin.html",
  "./factory_detail.html",
  "./factory_edit_detail.html",
  "./factory_info.html",
  "./factory_inspection.html",
  "./factory_search.html",
  "./faq.html",
  "./forgot_password.html",
  "./history_visibility_settings.html",
  "./history_detail.html",
  "./manual.html",
  "./privacy.html",
  "./qr_scan.html",
  "./register.html",
  "./reset_password.html",
  "./terms.html",
  "./tokushoho.html",
  "./user_detail.html",
  "./user_fav_shops.html",
  "./user_fav_shop_edit.html",
  "./user_inspection.html",
  "./user_line_callback.html",
  "./user_login.html",
  "./user_mypage.html",
  "./user_past_vehicles.html",
  "./user_sub_invite_accept.html",
  "./vehicle_detail.html",
  "./staff_admin.js",
  "./vin-search.js",
  "./account_withdraw.html",
  "./user_detail.htm",
  "./common.css?v=20261130-v638",
  "./app.js?v=20261130-v638",
  "./owner-platform.js?v=20261130-v638",
  "./vendor/qr/qrcode.js?v=20261130-v638",
  "./owner-platform-ui.js?v=20261130-v638",
  "./gemini-ocr.js?v=20261130-v638",
  "./staff_admin.js?v=20261130-v638",
  "./vin-search.js?v=20261130-v638",
  "./fleet-check-sheet.css?v=20261130-v638",
  "./fleet-check-sheet.js?v=20261130-v638",
  "./fleet-check-sheet-pdf.js?v=20261130-v638",
  "./rental-fleet.css?v=20261130-v638",
  "./rental-fleet.v61.js?v=20261130-v638"
];

// Hash the exact response bytes. The release manifest admits only the approved LF/CRLF byte sequences.
// Changing these files requires new hashes AND a new CACHE_NAME.
// Both bare URLs (already-open pages) and versioned URLs must contain the same release bytes.
const RELEASE_SHA256 = {
  "./admin_dashboard.html": [
    "75843ba33ae57526a57b67ad3173063599ac35a7c774080dfec45cc9b03a029f",
    "5e575be2c5f6091dee2100e5c268501c7d90e67173c8a43609717b4dc8b29a35"
  ],
  "./app.js": [
    "b5b3596ff1b8d948f94a041879a7311858a5a2206d2ff0f2c5be177b787cf5a7",
    "15707bab327f12c48c22e3808a6c94a7e1add0b4289a2b10a019ea47abce3169"
  ],
  "./biz_register.html": [
    "c2dd4ecb4c55615c75dd3957f9d2d4c4aa8124bcbf1caa67619a6179259d50e5",
    "eb942ef273ca0bcb2f21b3df32922c4b2274678afd86551f5c84ba4284e5be2c"
  ],
  "./car_add.html": [
    "eadc7b6e48e9b2e194b069bfc6a6dc1506d67a06872c5d2722f34ff714f55587",
    "58aed304a72c6b09b0f91ebcf7c642f71b03ab0abbfaeefb66550a467409a2ef"
  ],
  "./car-add-date.js": [
    "4458b2a5c43b9e5738b06441e53bdc187ad1cc4a666709fc98e980193dac8257",
    "75a157f6b047cdcf356d5381aa9eb56a64b7cae63d095b37f4c4a061e19db1af"
  ],
  "./change_password.html": [
    "9e0de73a4354a2024e3df353e16c6cd14a198c73a9d85210f47bd9e3454ab94e",
    "f8d53c4aba9ef3660813476b4fe0fea1fee3ca99f6b5b11c56859eefc6f5274e"
  ],
  "./common.css": [
    "117c234a05465ef84da6826098421b86c4765e98ca9a8275e20186bef0fc98c5",
    "2d07c7e219d74975e5c2a452011a052aa3277d587273c8fa03702585c23f187c"
  ],
  "./contact.html": [
    "91a87c73947fb9db3d11da5f04e79cf8304a1aebea6faecd41aab7fa46cdb721",
    "e3ab8b92e9d2a3f695e6f7bba79d74166fff14f9354afdc4896ec8292e7a56f4"
  ],
  "./daily_history.html": [
    "a4fe7048fe1f614d55108004c18c1119d5951871a99c0d5e08fe98a488bb13b8",
    "18b1af2f06c5e02bc770489188648d672366a0ff798287769909267ac306c519"
  ],
  "./daily_history_detail.html": [
    "853e44b49b908c16db0b79e6a759f16564e5e31ae99a4d0cd582851e78acf02f",
    "5ad3327a6f02937a57bb2e061ac0f6cfd894f51f9eec8ab29c662086477288cd"
  ],
  "./dealer_admin.html": [
    "282490fe8aee8b4d132d7f31cdcc11cc39b1f9db5ce9a6086af55e04ae73fe19",
    "1d7b03977356b2d461aea66ecc16177d844521ccfb7a17bb4df90ec8a0657e86"
  ],
  "./dealer_home.html": [
    "2be1330e84ab11e738cb4f5db606c6924039876c9bec81ca85c648831ab0e556",
    "5975e0e44528571f253aa2c0f69d1ef2c2b4b7c19a53172e6713fe2957e99aad"
  ],
  "./dealer_info.html": [
    "c1aea158536f2d06d06e71047d6e0b12656fa5c6fbddbcba3aa84f9e44a67cfa",
    "8f73ad0a61afa42aa4b0c62953ca5ce88dd4f208c3f40c305cdbbf5af2227036"
  ],
  "./dealer_input.html": [
    "ba2c7be2734430823c0081e7287474bb025fda7169b09cd07073c49a4ed572ba",
    "9f1ed0521835f9f345d33659810dbceb5f0cbd514d800d081e0329c69e5a917a"
  ],
  "./demo_preview.html": [
    "fe10f004585e9926f5bd4ec5166d3064687763cfc9e927e115b8ba4be438044f",
    "379312e2596ccc15511a1fb7cd2ec328a647b4b80f7ad6143ce0e20b171f22d3"
  ],
  "./detail.html": [
    "2e71fd9f628abc96f800b6182ebbc8e56c71b920f94ce0872d35b02fb867985d",
    "9cd85d5c42477fad2322171a665d4d80acef462bf89de70c5abe3a7732b3e0d6"
  ],
  "./factory_admin.html": [
    "6aa1efd75c1ee8285fe11145f013bccc665771c5340f97305f220314ca297cf8",
    "7825f13d9d413d1e4fdab15c8b13a1881300103620b4ffda76ef236c4e282359"
  ],
  "./factory_detail.html": [
    "87577c9387be0db8da35a4d6f4f44130186438351666b486351a4dfbccf57485",
    "04853fb05c9b4c4ce781c1afd0c7f5fe6e59043030e61e970adf2d74c150639b"
  ],
  "./factory_edit_detail.html": [
    "733b6c7938bbd84a4917ef25ca6d0f3a6f6b1c7813abd63eb8f14cadcc3120a6",
    "eeab3c5ace2390637081ebcc563f495405a079f9c0e1533029c998805371137e"
  ],
  "./factory_edit_list.html": [
    "e03977b3aeee504353974c2360d4df2cc4f30c592b3c9b3fe89db711edc0e89a",
    "f752e29f2e8d0d9bc2d699e170e0ce3a46be7d11a0883273b3dbd5273b136d3f"
  ],
  "./factory_history.html": [
    "069586420a2624c9f86449608f008cf52e7256545fc900975f0a72714cf0b81f",
    "38fec2f42a45b2cbaf64ab4c5200c80e0215dca6da5dd6bde9d3931ad69d8605"
  ],
  "./factory_home.html": [
    "afe40330b191df2fcdfad5ac10d9d2ebd4b98949edba00d0ad009b7d5625850d",
    "480e1cd2e0fc4655b1580569636604c14154f3f4ea81d4e228167accf55195cf"
  ],
  "./factory_info.html": [
    "3657b04542e1c127eb8625ceec8c76ac7efd19687a760b7a619b8ae71ef61f03",
    "bc6e3870ed1a26b73877077638acf506cea070083749c9a9e4bc2122a39efe00"
  ],
  "./factory_input.html": [
    "0452e4ed7d94c12898af6801ba29dabe0e53867120c974bb99896a9e397b8a2b",
    "20560822d29e9535e31d26e642c24d59995b981b5cff9a5a65dd99095d4fac1f"
  ],
  "./factory_inspection.html": [
    "22a077925906d3f189702689063ab262db6c6acc88f5f856ab7a2d938df6ffd0",
    "1a57266ceed3af97ed1ac3e6862e2b11cc34d4dc4ba1edba1a768caee9bb4ff9"
  ],
  "./factory_search.html": [
    "fd1f4ea5b19034e2699c046cf587436da00aed7a23d385f6de9580a26630ce60",
    "e06edeb740959cb493f976e2b36981a8b8243c9999b5ee347c4fff6034a17839"
  ],
  "./faq.html": [
    "4074e3006a801f60486f765de1381fd774fc452ce656cef1f55cf86b53c2e9ee",
    "499662772a40c4c03e79fe6b8b847ef61ea88f4b8e4e3ef5e2ef0d92831c2210"
  ],
  "./fleet_check_sheet.html": [
    "af1695f0b80340f842ed4381537eeef43b53ecb7d5693abd776f44abe3756bda",
    "35303e963f8225c88c1bb75c5f10f2b73705409a0ceb6a63077d74d19bf7e9dd"
  ],
  "./fleet-check-sheet.css": [
    "2949529d5139af1eaf96e233b6b37aca030134b48598045ec54f078fb0a03f5c",
    "bb78956fa062dd763693534c4bece1c4625cd5cd4a4596366632bfcb8f216cc0"
  ],
  "./fleet-check-sheet.js": [
    "c56233eb0643972da7fce628a6661d0d25d8e37889206e4ae249400eb89da14e",
    "8065ae330fbefbb4060175650fa6945ead0597c3c8d8d5f928c04de5fa173493"
  ],
  "./fleet-check-sheet-pdf.js": [
    "e69861c25682712c47fdf743d027fa1a8ee98f9fddbf5b86bd5e087c4dffa88e",
    "3a14b1a58ecec3d0cd78bf27d5f4dce76c45b2716e4cc4595090e23c46edc236"
  ],
  "./forgot_password.html": [
    "fb498436e0f534b44a0c8f481430b69b359fde6a23d8755b136830c92e8129b7",
    "8a6d97391281d64c07c15f0237198023d9869d288d3ea9c5a4c7b068bed9c994"
  ],
  "./gemini-invoice-ocr.js": [
    "96b4d24691a84ffd58046fbf7270e0107cfd4eb27debb9a0f33c9f98f32b03d7",
    "6cc98c30bea1ee53e9d437de91aa8688e841fa124aff999d8b390425759b58e5"
  ],
  "./gemini-ocr.js": [
    "bdf43f4fd276473dc69b106a7da67103167b4c315ff21317e906574a109cb113",
    "9ffd58d7d2dc31140cf93f26285c1af64f6f3ddc9f7c4b4bd9b07217f765e776"
  ],
  "./history.html": [
    "afb6f29c6d9a8ede62b34cf3f812eed9b5a7b561ddfc0d8f88bd66880d47d4a6",
    "a449607cc5e9fd00c4798de8874fe96caceff95e26fc57f7651c6511e3d4f605"
  ],
  "./history_detail.html": [
    "02f1281b982fd9525bd424292ff8a954ef58bebe137942dba3eb7c154991509a",
    "77ae51fa9d25199533ac8af06ddaf9ac9a0190d39842d5017b21cae5a53c4c6b"
  ],
  "./history_visibility_settings.html": [
    "40e20667b643df12b78a11687690ee0f36f74b51dfb2310c21333d7313f8c1d1",
    "6dd7af0a0548fe1b4fdb807458e4715bd72f3685115bc7853e935bc1cc8a62a4"
  ],
  "./index.html": [
    "4864a81ab7dd36659ea20a1da86795b1436746b75cb8b06186dbef803fd842ae",
    "80c37ddd1488bd1aa780ef94175ef53fa2bff27d6167266b9fb7386a8509efc4"
  ],
  "./inspection_biz.html": [
    "cc815af3f58931991a21396cbebc01dfdedaebafd3e378618aade993f92ee6e4",
    "d5c86b629c0d07b44243950532446250b79f81e2f4814e8a1e9dff64aa24f415"
  ],
  "./inspection_user.html": [
    "5d6d3cae850fd34e0ac5e554fbd38bd82a352772a17c625b88eb5ed7dac2ce5d",
    "e2a19709d8c50abdb3f164eff23e8aa249a6ceb7047264f15107457cdc49e152"
  ],
  "./login.html": [
    "7a049abc033f208add14c8e6f8dc5eeee52aaaec1456c8f577bed36735f17cf2",
    "117e0acd417bd3f5e95da4a4906d715760f48ce7ea2238c7d9fc016551a851cd"
  ],
  "./maintenance_input.html": [
    "b1a265319899cc24231ee2644c239321fb28649ee49b407f2503921db937d9e4",
    "57b9a93769ce604664d24888bb5ebea9f1a5f16202f07c1762fc06b7a589ff49"
  ],
  "./manual.html": [
    "12b0bf3df95b10224342fa301fdfb23c2992c90697bb48accc3d0daadd379fe0",
    "1a9fe88e052df1fe78d5d5e37d1fbdc71da0508fcc19288cc1b30a641c59df55"
  ],
  "./offline.html": [
    "bed67692f7237bb9cc02c007ddf3a1bbc5021967f7fd3ba6a4b8feb960006c02",
    "c190ede5268dab9889c36628877fb45e030791e5d47a768a9b6f97e7be8a1478"
  ],
  "./owner-platform.js": [
    "f4d3316cdfe72ea0ed6e753ad74f758eea10a2e4afdde81f48a5cff96fecbd29",
    "99c6f191bbcad58bb0a804960f988174d577f5e9a9bfb7b4407e04dc52ea5979"
  ],
  "./owner-platform-ui.js": [
    "0721f47e1b3b72f416719ece63096e9f8ab9250218cfdc6401ee7edbf749c945",
    "62c0a1ea822dae5e5360b961300018171d217158b532abb1b8feab06f8b48119"
  ],
  "./privacy.html": [
    "6f34c0f3b45331bd5778c415be927ed7605b7827d024405676d9e03a1ce1226f",
    "847945f28acfca1886cb28b7137aa810297d3f794c35a192b3256891ce09e8ba"
  ],
  "./qr_scan.html": [
    "c4d50b0e41c14855c8dcf4cd2c32646dcb5ee90f2d0ec0b0fd52b6166ab83778",
    "dc0054b80cba0c7f5c1b34ffdecafc6b19f852910ffb9091b9f2b2874a05deaf"
  ],
  "./register.html": [
    "6cd2a07e62efd6dc339cb220ead4f5c57470a2d47722b9b0945bdb1930007ea0",
    "824d6d9e558180a2c7e3ba7b5c87a1bccf322f79874f469d1e1f905ab8cacbfd"
  ],
  "./rental_fleet.html": [
    "2d150e61340e0784ee38093c2b776aac0d4ebd338198ce24fe502df504504a24",
    "539aadf6f4ab64db0608ccc832123bcde9ea59cb7bb77a805399853c99a078b3"
  ],
  "./rental-fleet.css": [
    "bd901b0d5ac3b7e7edacfb31f23e069d7e798018656be995a3df90676d352bd9",
    "87b639345fe19d362048936652a944b1e625fa9ad59327e9c5077d19bea8db0a"
  ],
  "./rental-fleet.js": [
    "228ed6b594838daf829a7025b28b08d6b838af5c6dc7391d77616323e95c06fc",
    "e72b7a92a4f0e901408e2c8cc61aa539f4eaa4dd75b4dafbacd0dedd04488885"
  ],
  "./rental-fleet.v61.js": [
    "70c731f096e921ace517bdf7fa400af6d7d2523a3ed2aad89b4715cf8b1d6d15",
    "6b52ba3823625e8e7c77fa9251072a5ab5e3b3d4fefc081747273928b3b6d3b0"
  ],
  "./reset_password.html": [
    "ad8dc56e6e382141d7a4ea00b12d62d90f6b54560774a0b2986209a60a72d340",
    "76c7c36afea735f75e6353021dc852da1020f4fece0856066a517a969f9627a9"
  ],
  "./ring-media-import.js": [
    "640d189cd264ac5b9060719f6eda573680b8c65cd6344e44c158e1aec89dbbea",
    "7d6821ff2bb52c70e2ca52ef2254e297300e3418f1aec160e98cc708d39308a8"
  ],
  "./splash.html": [
    "ea80dd71eb66b38c008c65ca67fe9834d614470331224e4c91a4b42849e56922",
    "8d9a85f84d3c0c80e20e5fb2b91bccf28e26d79452a6879d40540ce30b531232"
  ],
  "./staff_admin.js": [
    "050735c31339e28d0e2da85fbc5be1f155785453c1dd04a176c2d960f0c7fcc3",
    "d2a67581dbdbb291e68e0bc6581941c95b666c84863097c9b449c9324ea4bd80"
  ],
  "./terms.html": [
    "39f146cfddf8b06437b3009e978f21d7606a6cdc843065e0549104275bb3ce6f",
    "3b017af42ea771e70d4e187482fb15da90b3ce4899a6e6c74eaefb5a7f10e786"
  ],
  "./theme.js": [
    "82e4179bd9d4dd92ecbe26acfb589a5d9f48d9c9d93a4a1842bff0c6843cdd01",
    "bbdd7054d8272c9b9f726f96cce97058b55f77549fe00c763d43b80977d12920"
  ],
  "./tokushoho.html": [
    "a820e70b0fd566ddab48c30cdc33b316ee850f40234627bdb2d47fc9459a9968",
    "1b605b87a4329a8cbcf8fb58c26f02800b91552deb734190a25f309051751556"
  ],
  "./user_detail.html": [
    "982310c9c2b35b8b8e0533215fd41bf15c1ab3f5c66ceccec5151a3c589a450d",
    "1551d797d9fe7c11323f6e09f24334b9cfb4b3c3990ccf00857a898b9ed3a0f4"
  ],
  "./user_fav_shop_edit.html": [
    "440425e6404808fce267831ffb6abca2e456a1fd5d41bd41109499ade295c503",
    "6cc4c765160ff7f3078d33103e9d4a366dd3030ae280c459eb9e584ff7d0d504"
  ],
  "./user_fav_shops.html": [
    "fa1c867a79cb09a56c642d1bf379dddedc9e9c4d452e32c45a449bc8cf29bf7e",
    "8eafdafc0652450e0d1dda36ebd87c54703a1e9fe9886bb616312f850baf6376"
  ],
  "./user_history.html": [
    "fb8310b961c16ad1f99533b573acb6d6b87058f716f28b4b802735f0f710b372",
    "1c5931af55274f0b76d4bf8f8fe62d3ef98a8ee133c65958a3c85aae8a41e35c"
  ],
  "./user_home.html": [
    "446e775a5f422a1befa61542c63b2b818ccbd408c8ef2d94b50de0d42fa215d1",
    "9af24f2ad3e0738ec8e3451209ee281eb52efadb0bfa665dca5775af1caa0314"
  ],
  "./user_inspection.html": [
    "f558c677a8c8347f3f2c3606e7754e7c0154a5523bfa96ebb8c414f2a9f51187",
    "089a31ebbd1505ac14dec5655b9c7280ec49f2d1ed3d0b17abe3d1b5c5a93903"
  ],
  "./user_inspection_history.html": [
    "f0cba67a07914fb866139346b8dc17823c46e0e43de1f207f727550c0fde5ada",
    "7bd89267ba5990a67f994457141f7ad8f8948c3e3c107bee93d29d9272c4239d"
  ],
  "./user_line_callback.html": [
    "d4097d3e9209455477be6ac25501bfdafec82bbb5d08bc777e91f746ed0b41a2",
    "85f8e7bb93f9e50c526ea06ed8ecbe7de6ea9877421935ce40ae21746e101f91"
  ],
  "./user_login.html": [
    "565126a078a1dc55723eba50c097af2159f2af2e35351d7269a8ca4624f26013",
    "4da05a5938a61de9021337f35748e2d9f14747dcd35decaec752494f437d0104"
  ],
  "./user_mypage.html": [
    "51228b265001db5db1fddccc09788168f9de3a5c101699b3fa84d70eabf388a7",
    "3baaa3cf25c1357e0621d6707ec6b214af4587c4efc499d387b4e9ea9dc32bcf"
  ],
  "./user_past_vehicles.html": [
    "bc8caf30b6cd7f994ec1c767f68af3b5e2cf1499874b70cf2c543caa69282525",
    "1e25e2f1ca23fed76e8dffc637549e76aa16334a4a0f229f1ce702754059bfc7"
  ],
  "./user_sub_invite_accept.html": [
    "4d1fb69c2070c935f90ae43d847ea2079bbae4267a5921bd0d76ebdcae601c65",
    "c88c3da8096eaf23c3388f2eb3c7bdec93fb9fef2a3d0b56885b97abb5743b8e"
  ],
  "./vehicle_detail.html": [
    "85b7433f465a186d1c43b24f14e841e2e17bba3ce72498aed8d05d5faec8de11",
    "7c653f2c08efd8f708fdf26ca6166069f1795f74614e156d078c719b17467650"
  ],
  "./vehicle_info.html": [
    "10c3a9017bc5425a496bb60a1bd44026c9e6cc35ea5b420791ac57a8c3f69870",
    "c8bc09a3b51d0d2449fb4895078bc57532006c2f4224e3488c1e7b66b97f18d1"
  ],
  "./vehicles.html": [
    "73bc18e820f292350be2baae4330bdcaea9e020e4bfef400bf2337e3b18a0c92",
    "0dbba325cae079295b608d75ef00d95d2abe41e89396a7561d99f6b1ba834795"
  ],
  "./vendor/pdfjs/pdf.min.mjs": [
    "410b149eae133506e6c3f2764e95d5d444fa706bbc450d6e63060ea7605c707d",
    "11c8ed9baf31ed90572cffefecf09fca3f6a6a4e17eb5b5fc12a0b4d964a8376"
  ],
  "./vendor/pdfjs/pdf.worker.min.mjs": [
    "094d2c8f779f6bc19d81bca80711748a63b4a95ffa79a5b67f9fcc6cd8c85e3b",
    "b6bc13c22ccd75825e883c049607e658f9a8c21815d167e5c5dca7f1eeb38f50"
  ],
  "./vendor/pdf-lib.min.js": [
    "0f9a5cad07941f0826586c94e089d89b918c46e5c17cf2d5a3c6f666e3bc694f",
    "e407401e1d27c95af336de6c0583ec048b7decf4b9c3d60f14de0f7b5b0e4ecc"
  ],
  "./vendor/qr/qrcode.js": [
    "18ae399f81182bc9de916e9c77b195df20cc58d6f2d55a62b085a299f1bf1780",
    "4b6133cbb5a13ecdc26cfa897d0daf7bb9b08232032cdd381e82f2baf3653b5f"
  ],
  "./vin-search.js": [
    "9080f6763a29c15f3dcc102df07b185b074babfbbba180348a6bab14b75c8c05",
    "2818fc73715585324cca43bda8dec6745a962b4200ce57115a08ecb2a13a1d71"
  ],
  "./account_withdraw.html": [
    "6ccdcbe56acaf50a9840d71ce964b18a694bc31a7186b45710b849b6b1333ffd",
    "f8ae5d2985ac779a1f6d3aefb0507e518fc168a301345f0cddb9336aadbc61cb"
  ],
  "./user_detail.htm": [
    "046a35655a6ec5a611fbe76374dc1a6c24c91c15fe464867d9b7a48fecd22543",
    "f803347a959d296f2605db68b749dd342a437c2042ed8c9a0ed67bb97a1c0081"
  ]
};
const PRECACHE_KEYS = PRECACHE_URLS.map(url => new URL(url, self.location.href).href);

async function fetchWithTimeout(req, ms) {
  const controller = new AbortController();
  let timer;
  try {
    return await Promise.race([
      fetch(req, { signal: controller.signal }),
      new Promise((_, reject) => {
        timer = setTimeout(() => { controller.abort(); reject(new Error('TIMEOUT')); }, ms || 8000);
      })
    ]);
  } finally { clearTimeout(timer); }
}

async function verifyReleaseResponse(url, response) {
  if (!response || !response.ok || response.type === 'opaque') throw new Error('PRECACHE_FAILED: ' + url);
  const key = './' + (new URL(url, self.location.href).pathname.slice(new URL('./', self.location.href).pathname.length) || 'index.html');
  const expected = RELEASE_SHA256[key];
  if (expected) {
    const bytes = await response.clone().arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const actual = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
    if (!(Array.isArray(expected) ? expected.includes(actual) : actual === expected)) throw new Error('RELEASE_MISMATCH: ' + key);
  }
}

async function verifyPrecache(cache) {
  for (const url of PRECACHE_URLS) await verifyReleaseResponse(url, await cache.match(url));
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE_NAME);
      for (const url of PRECACHE_URLS) {
        // Reload bypasses HTTP max-age. Bound body reading/cache.put too (not just response headers).
        const controller = new AbortController();
        let timer;
        try {
          await Promise.race([
            (async () => {
              const response = await fetch(new Request(url, { cache: 'reload', signal: controller.signal }));
              await verifyReleaseResponse(url, response);
              if (controller.signal.aborted) throw new Error('TIMEOUT');
              await cache.put(url, response);
            })(),
            new Promise((_, reject) => {
              timer = setTimeout(() => { controller.abort(); reject(new Error('PRECACHE_TIMEOUT: ' + url)); }, 15000);
            })
          ]);
        } finally { clearTimeout(timer); }
      }
      await verifyPrecache(cache);
      // Never replace a working worker until its replacement is complete.
      await self.skipWaiting();
    } catch (error) {
      await caches.delete(CACHE_NAME);
      throw error; // rejecting install keeps the current worker + cache alive
    }
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await verifyPrecache(await caches.open(CACHE_NAME));
    const names = await caches.keys();
    await Promise.all(names.filter(name => /^car-nappy-v/.test(name) && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // Precached release files are immutable. Background refresh of individual shell files
  // would combine a new HTML with old JS/CSS while another worker is still installing.
  let releaseKey = PRECACHE_KEYS.includes(url.href) ? url.href : null;
  if (!releaseKey && req.mode === 'navigate') {
    const pageKey = new URL(url.pathname, url.origin).href;
    if (PRECACHE_KEYS.includes(pageKey)) releaseKey = pageKey;
  }
  if (releaseKey) {
    event.respondWith(caches.open(CACHE_NAME).then(async cache => {
      const cached = await cache.match(releaseKey);
      if (cached) return cached;
      // Cache eviction: only refill from matching release content, never from an older bundle.
      try {
        const response = await fetchWithTimeout(new Request(releaseKey, { cache: 'reload' }));
        await verifyReleaseResponse(releaseKey, response);
        await cache.put(releaseKey, response.clone());
        return response;
      } catch (_) {
        if (req.mode === 'navigate') return (await cache.match(OFFLINE_URL)) || Response.error();
        return Response.error();
      }
    }));
    return;
  }
  // Only this pinned PDF.js pair may share queryless precache entries.
  // A different version or unrelated query must never use these entries.
  const pdfBase = new URL('./vendor/pdfjs/', self.location.href);
  const pdfCanonical = url.origin === pdfBase.origin &&
    (url.pathname === pdfBase.pathname + 'pdf.min.mjs' || url.pathname === pdfBase.pathname + 'pdf.worker.min.mjs') &&
    url.searchParams.get('v') === '4.2.67' &&
    Array.from(url.searchParams.keys()).every(k => k === 'v' || k === 'ringtry');
  if (pdfCanonical) {
    const key = new URL(url.pathname, url.origin).href;
    event.respondWith(caches.open(CACHE_NAME).then(async cache => {
      const cached = await cache.match(key);
      if (cached) return cached;
      const res = await fetch(req);
      if (res && res.ok) await cache.put(key, res.clone());
      return res;
    }));
    return;
  }
  const isAppShell = url.origin === self.location.origin &&
    /\.(html|js|mjs|css|json)$/.test(url.pathname);

  if (isAppShell) {
    event.respondWith(
      caches.open(CACHE_NAME).then(function (cache) {
        return cache.match(req).then(function (cached) {
          var networkUpdate = fetchWithTimeout(req, req.mode === "navigate" ? 5000 : 8000)
            .then(function (res) {
              if (res && res.ok) {
                return cache.put(req, res.clone()).then(function () { return res; });
              }
              return res;
            })
            .catch(function () { return null; });

          if (cached) {
            // iOS Safari terminates the worker after respondWith unless the refresh is kept alive.
            event.waitUntil(networkUpdate);
            return cached;
          }

          return networkUpdate.then(function (res) {
            if (res) return res;
            if (req.mode === "navigate") {
              return cache.match(OFFLINE_URL);
            }
            throw new Error("offline");
          });
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (cached) { return cached || fetch(req); })
  );
});
