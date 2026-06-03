let map;
let userMarker=null,radiusCircle=null,selectedSchoolLine=null,selectedSchoolMarker=null;
let schoolMarkers=[],userLocation=null,allSchools=[],schoolsInRadius=[];
const defaultCenter=[-5.5483,95.3238];

const latInput=document.getElementById("latInput");
const lngInput=document.getElementById("lngInput");
const provinceSelect=document.getElementById("provinceSelect");
const citySelect=document.getElementById("citySelect");
const districtSelect=document.getElementById("districtSelect");
const categorySelect=document.getElementById("categorySelect");
const radiusSelect=document.getElementById("radiusSelect");
const schoolSelect=document.getElementById("schoolSelect");
const searchInput=document.getElementById("searchInput");
const schoolList=document.getElementById("schoolList");
const summary=document.getElementById("summary");
const resultBox=document.getElementById("resultBox");
const debugBox=document.getElementById("debugBox");
const btnLoadSchools=document.getElementById("btnLoadSchools");
const btnCalculate=document.getElementById("btnCalculate");

document.getElementById("btnLocate").addEventListener("click",getUserLocation);
document.getElementById("btnManual").addEventListener("click",useManualLocation);
btnLoadSchools.addEventListener("click",loadSchools);
btnCalculate.addEventListener("click",calculateSelectedSchoolDistance);
provinceSelect.addEventListener("change",loadCities);
citySelect.addEventListener("change",loadDistricts);
districtSelect.addEventListener("change",clearSchoolData);
categorySelect.addEventListener("change",clearSchoolData);
radiusSelect.addEventListener("change",()=>{drawRadius();applyRadiusAndSearch();});
searchInput.addEventListener("input",applyRadiusAndSearch);
schoolSelect.addEventListener("change",()=>{btnCalculate.disabled=!schoolSelect.value;if(schoolSelect.value)calculateSelectedSchoolDistance();});

initMap();
loadProvinces();

function initMap(){
  map=L.map("map").setView(defaultCenter,13);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"&copy; OpenStreetMap contributors"}).addTo(map);
  map.on("click",e=>{
    latInput.value=e.latlng.lat.toFixed(6);
    lngInput.value=e.latlng.lng.toFixed(6);
    setUserLocation(e.latlng.lat,e.latlng.lng);
    clearSchoolData();
  });
}

async function loadProvinces(){
  provinceSelect.innerHTML='<option value="">Memuat provinsi...</option>';
  try{
    const data=await proxyGet({type:"provinces"});
    fillSelect(provinceSelect,data.items||[],"Pilih provinsi");
    debugBox.textContent=`Provinsi berhasil dimuat.\nSumber: ${data.source || "-"}`;
  }catch(error){
    provinceSelect.innerHTML='<option value="">Gagal memuat provinsi</option>';
    debugBox.textContent="ERROR PROVINSI:\n"+error.message+"\n\nPastikan deploy memakai Netlify CLI/Git, bukan drag and drop biasa.";
  }
}

async function loadCities(){
  clearSchoolData();
  const provinceCode=provinceSelect.value;
  citySelect.innerHTML='<option value="">Pilih kabupaten/kota</option>';
  citySelect.disabled=true;
  districtSelect.innerHTML='<option value="">Pilih kabupaten/kota dulu</option>';
  districtSelect.disabled=true;
  if(!provinceCode)return;
  try{
    citySelect.innerHTML='<option value="">Memuat kabupaten/kota...</option>';
    const data=await proxyGet({type:"regencies",code:provinceCode});
    fillSelect(citySelect,data.items||[],"Pilih kabupaten/kota");
    citySelect.disabled=false;
    debugBox.textContent=`Kabupaten/kota berhasil dimuat.\nSumber: ${data.source || "-"}`;
  }catch(error){
    citySelect.innerHTML='<option value="">Gagal memuat kabupaten/kota</option>';
    debugBox.textContent="ERROR KABUPATEN/KOTA:\n"+error.message;
  }
}

async function loadDistricts(){
  clearSchoolData();
  const cityCode=citySelect.value;
  districtSelect.innerHTML='<option value="">Pilih kecamatan</option>';
  districtSelect.disabled=true;
  if(!cityCode)return;
  try{
    districtSelect.innerHTML='<option value="">Memuat kecamatan...</option>';
    const data=await proxyGet({type:"districts",code:cityCode});
    fillSelect(districtSelect,data.items||[],"Pilih kecamatan");
    districtSelect.disabled=false;
    debugBox.textContent=`Kecamatan berhasil dimuat.\nSumber: ${data.source || "-"}`;
  }catch(error){
    districtSelect.innerHTML='<option value="">Gagal memuat kecamatan</option>';
    debugBox.textContent="ERROR KECAMATAN:\n"+error.message;
  }
}

async function proxyGet(params){
  const qs=new URLSearchParams(params);
  const url=`/.netlify/functions/api?${qs.toString()}`;
  const res=await fetch(url);
  const text=await res.text();
  let data;
  try{data=JSON.parse(text);}catch{data={error:text};}
  if(!res.ok || data.ok===false){
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

function fillSelect(select,items,placeholder){
  select.innerHTML="";
  const first=document.createElement("option");
  first.value="";
  first.textContent=placeholder;
  select.appendChild(first);
  items.forEach(item=>{
    const option=document.createElement("option");
    option.value=item.code;
    option.textContent=item.name;
    select.appendChild(option);
  });
}

function getUserLocation(){
  if(!navigator.geolocation){alert("Browser kamu belum mendukung fitur lokasi.");return;}
  summary.innerHTML="Mengambil lokasi kamu...";
  navigator.geolocation.getCurrentPosition(
    pos=>{
      const lat=pos.coords.latitude,lng=pos.coords.longitude;
      latInput.value=lat.toFixed(6);
      lngInput.value=lng.toFixed(6);
      setUserLocation(lat,lng);
      clearSchoolData();
    },
    ()=>{alert("Gagal mengambil lokasi. Pastikan izin lokasi di browser sudah aktif.");summary.innerHTML="Lokasi belum aktif. Coba izinkan akses lokasi di browser.";},
    {enableHighAccuracy:true,timeout:10000,maximumAge:0}
  );
}

function useManualLocation(){
  const lat=parseFloat(latInput.value),lng=parseFloat(lngInput.value);
  if(Number.isNaN(lat)||Number.isNaN(lng)){alert("Isi latitude dan longitude dengan benar.");return;}
  setUserLocation(lat,lng);
  clearSchoolData();
}

function setUserLocation(lat,lng){
  userLocation={lat,lng};
  if(userMarker)map.removeLayer(userMarker);
  userMarker=L.marker([lat,lng],{title:"Lokasi Saya"}).addTo(map);
  userMarker.bindPopup("<b>Lokasi Saya</b><br>Titik awal perhitungan jarak.").openPopup();
  drawRadius();
}

function drawRadius(){
  if(!userLocation)return;
  const radiusMeter=parseInt(radiusSelect.value,10);
  if(radiusCircle)map.removeLayer(radiusCircle);
  radiusCircle=L.circle([userLocation.lat,userLocation.lng],{radius:radiusMeter,color:"#2563eb",fillColor:"#3b82f6",fillOpacity:.14}).addTo(map);
  map.fitBounds(radiusCircle.getBounds());
}

async function loadSchools(){
  if(!userLocation){alert("Tentukan lokasi kamu dulu.");return;}
  if(!districtSelect.value){alert("Pilih provinsi, kabupaten/kota, dan kecamatan dulu.");return;}
  clearSelectedSchoolView();
  clearSchoolMarkers();

  const category=categorySelect.value;
  const districtCode=stripDots(districtSelect.value);
  const districtName=getSelectedText(districtSelect);
  const radiusKm=parseInt(radiusSelect.value,10)/1000;

  summary.innerHTML=`Mengambil data ${category} di ${districtName}...`;
  debugBox.textContent="Menghubungi proxy data sekolah...";
  schoolList.innerHTML='<p class="empty-state">Mengambil data sekolah...</p>';
  btnLoadSchools.disabled=true;
  btnLoadSchools.textContent="Sedang mengambil data...";

  try{
    const data=await proxyGet({type:"schools",category,district:districtCode});
    const rawSchools=data.items||[];
    allSchools=rawSchools.map(normalizeSchool).filter(Boolean).map(school=>({
      ...school,
      distance:calculateDistanceKm(userLocation.lat,userLocation.lng,school.lat,school.lng)
    })).sort((a,b)=>a.distance-b.distance);

    debugBox.textContent=`Sumber data sekolah: ${data.source || "-"}\nKategori: ${category}\nKode kecamatan: ${districtCode}\nData mentah: ${rawSchools.length}\nData koordinat valid: ${allSchools.length}`;
    searchInput.disabled=allSchools.length===0;
    applyRadiusAndSearch();
    summary.innerHTML=`Data sekolah berhasil diambil.<br>Wilayah: <b>${districtName}</b><br>Kategori: <b>${category}</b><br>Radius aktif: <b>${radiusKm} km</b><br>Total data dengan koordinat: <b>${allSchools.length}</b>`;
  }catch(error){
    debugBox.textContent="ERROR SEKOLAH:\n"+error.message;
    summary.innerHTML="Gagal mengambil data sekolah. Cek Status Data.";
    schoolList.innerHTML='<p class="empty-state">Data sekolah belum berhasil dimuat.</p>';
  }finally{
    btnLoadSchools.disabled=false;
    btnLoadSchools.textContent="Ambil Data Sekolah";
  }
}

function normalizeSchool(item){
  let lat,lng,id,name,category,status,accreditation,address,district,city,province,npsn;

  if(item.lokasi){
    const lokasi=item.lokasi||{},alamat=item.alamat||{};
    lat=Number(lokasi.lintang);lng=Number(lokasi.bujur);
    npsn=item.npsn||"-";
    id=String(item.npsn||item.nama||Math.random());
    name=item.nama||"Sekolah tanpa nama";
    category=item.bentukPendidikan||categorySelect.value;
    status=item.statusSatuanPendidikan||"-";
    accreditation=item.akreditasi||"-";
    address=buildAddressFromDevApi(alamat);
    district=alamat.nama_kecamatan||"-";
    city=alamat.nama_kabupaten||"-";
    province=alamat.nama_provinsi||"-";
  }else{
    lat=Number(item.lintang);lng=Number(item.bujur);
    npsn=item.npsn||"-";
    id=String(item.id||item.npsn||item.sekolah||Math.random());
    name=item.sekolah||item.nama||"Sekolah tanpa nama";
    category=item.bentuk||categorySelect.value;
    status=item.status||"-";
    accreditation="-";
    address=[item.alamat_jalan,item.kecamatan,item.kabupaten_kota,item.propinsi].filter(Boolean).join(", ")||"Alamat belum tersedia";
    district=item.kecamatan||"-";
    city=item.kabupaten_kota||"-";
    province=item.propinsi||"-";
  }

  if(!Number.isFinite(lat)||!Number.isFinite(lng)||lat===0||lng===0)return null;

  const searchText=normalizeText([npsn,name,category,status,address,district,city,province].filter(Boolean).join(" "));
  return {id,npsn,name,category,status,accreditation,address,district,city,province,lat,lng,searchText};
}

function buildAddressFromDevApi(alamat){
  const parts=[alamat.jalan,alamat.nama_dusun,alamat.nama_desa,alamat.nama_kecamatan,alamat.nama_kabupaten,alamat.nama_provinsi].filter(Boolean);
  return parts.length?parts.join(", "):"Alamat belum tersedia";
}

function applyRadiusAndSearch(){
  clearSelectedSchoolView();
  const radiusKm=parseInt(radiusSelect.value,10)/1000;
  const keyword=normalizeText(searchInput.value||"");
  schoolsInRadius=allSchools.filter(s=>s.distance<=radiusKm).filter(s=>!keyword||getMatchScore(keyword,s)>0).map(s=>({...s,matchScore:keyword?getMatchScore(keyword,s):0})).sort((a,b)=>{
    if(keyword&&b.matchScore!==a.matchScore)return b.matchScore-a.matchScore;
    return a.distance-b.distance;
  });
  updateSchoolDropdown(schoolsInRadius);
  renderSchoolMarkers(schoolsInRadius);
  renderSchoolList(schoolsInRadius);
  if(allSchools.length>0){
    summary.innerHTML=`Total data: <b>${allSchools.length}</b><br>Masuk radius: <b>${schoolsInRadius.length}</b><br>Radius: <b>${radiusKm} km</b>`;
  }
}

function updateSchoolDropdown(schools){
  schoolSelect.innerHTML="";
  if(allSchools.length===0){schoolSelect.innerHTML='<option value="">Ambil data sekolah dulu</option>';schoolSelect.disabled=true;btnCalculate.disabled=true;return;}
  if(schools.length===0){schoolSelect.innerHTML='<option value="">Tidak ada sekolah dalam radius/filter</option>';schoolSelect.disabled=true;btnCalculate.disabled=true;return;}
  const first=document.createElement("option");
  first.value="";first.textContent="Pilih nama sekolah";schoolSelect.appendChild(first);
  schools.forEach(s=>{
    const option=document.createElement("option");
    option.value=s.id;option.textContent=`${s.name} | ${s.distance.toFixed(2)} km`;
    schoolSelect.appendChild(option);
  });
  schoolSelect.disabled=false;btnCalculate.disabled=true;
}

function renderSchoolMarkers(schools){
  clearSchoolMarkers();
  schools.forEach(s=>{
    const marker=L.marker([s.lat,s.lng]).addTo(map);
    marker.bindPopup(`<b>${escapeHtml(s.name)}</b><br>NPSN: ${escapeHtml(s.npsn)}<br>Kategori: ${escapeHtml(s.category)}<br>Jarak: ${s.distance.toFixed(2)} km`);
    schoolMarkers.push(marker);
  });
}

function renderSchoolList(schools){
  if(allSchools.length===0){schoolList.innerHTML='<p class="empty-state">Ambil data sekolah terlebih dahulu.</p>';return;}
  if(schools.length===0){
    schoolList.innerHTML='<p class="empty-state">Tidak ada sekolah yang masuk radius atau sesuai kata kunci. Coba perbesar radius, kosongkan pencarian, atau pilih kecamatan lain.</p>';
    return;
  }
  schoolList.innerHTML=schools.map((s,i)=>{
    const routeUrl=makeGoogleMapsRouteUrl(userLocation.lat,userLocation.lng,s.lat,s.lng);
    return `<article class="school-item">
      <span class="badge">${escapeHtml(s.category)}</span>
      <h3>${i+1}. ${escapeHtml(s.name)}</h3>
      <p><b>NPSN:</b> ${escapeHtml(s.npsn)}<br><b>Status:</b> ${escapeHtml(s.status)}<br><b>Akreditasi:</b> ${escapeHtml(s.accreditation)}<br><b>Jarak:</b> ${s.distance.toFixed(2)} km<br><b>Alamat:</b> ${escapeHtml(s.address)}</p>
      <div class="school-actions"><a class="small-btn route-btn" href="${routeUrl}" target="_blank" rel="noopener">Buka Rute</a><a class="small-btn focus-btn" href="#" onclick="selectSchoolFromList('${escapeJs(s.id)}'); return false;">Pilih Sekolah</a></div>
    </article>`;
  }).join("");
}

function calculateSelectedSchoolDistance(){
  const selectedId=schoolSelect.value;
  if(!selectedId){btnCalculate.disabled=true;resultBox.innerHTML="Pilih nama sekolah dulu.";return;}
  const school=allSchools.find(s=>s.id===selectedId);
  if(!school){resultBox.innerHTML="Data sekolah tidak ditemukan.";return;}
  btnCalculate.disabled=false;
  showSelectedSchoolDistance(school);
}

function showSelectedSchoolDistance(school){
  clearSelectedSchoolView();
  const radiusKm=parseInt(radiusSelect.value,10)/1000;
  const routeUrl=makeGoogleMapsRouteUrl(userLocation.lat,userLocation.lng,school.lat,school.lng);
  selectedSchoolMarker=L.marker([school.lat,school.lng]).addTo(map);
  selectedSchoolMarker.bindPopup(`<b>${escapeHtml(school.name)}</b><br>NPSN: ${escapeHtml(school.npsn)}<br>Jarak: ${school.distance.toFixed(2)} km`).openPopup();
  selectedSchoolLine=L.polyline([[userLocation.lat,userLocation.lng],[school.lat,school.lng]],{color:"#dc2626",weight:4,opacity:.85}).addTo(map);
  map.fitBounds(L.latLngBounds([[userLocation.lat,userLocation.lng],[school.lat,school.lng]]),{padding:[40,40]});
  resultBox.innerHTML=`<div class="result-title">${escapeHtml(school.name)}</div>
    <div><strong>NPSN:</strong> ${escapeHtml(school.npsn)}</div>
    <div><strong>Kategori:</strong> ${escapeHtml(school.category)}</div>
    <div><strong>Status:</strong> ${escapeHtml(school.status)}</div>
    <div><strong>Akreditasi:</strong> ${escapeHtml(school.accreditation)}</div>
    <div><strong>Jarak dari lokasi kamu:</strong> ${school.distance.toFixed(2)} km</div>
    <div><strong>Radius pencarian:</strong> ${radiusKm} km</div>
    <div><strong>Status radius:</strong> ${school.distance<=radiusKm?"Masuk dalam radius":"Di luar radius"}</div>
    <div><strong>Alamat:</strong> ${escapeHtml(school.address)}</div>
    <div class="result-actions"><a class="small-btn route-btn" href="${routeUrl}" target="_blank" rel="noopener">Buka Rute</a><a class="small-btn focus-btn" href="#" onclick="focusSchool(${school.lat}, ${school.lng}, '${escapeJs(school.name)}'); return false;">Lihat Peta</a></div>`;
}

function selectSchoolFromList(id){
  const school=allSchools.find(s=>s.id===id);
  if(!school)return;
  schoolSelect.value=school.id;btnCalculate.disabled=false;showSelectedSchoolDistance(school);
}

function clearSchoolData(){
  allSchools=[];schoolsInRadius=[];clearSchoolMarkers();clearSelectedSchoolView();
  schoolSelect.innerHTML='<option value="">Ambil data sekolah dulu</option>';schoolSelect.disabled=true;
  searchInput.value="";searchInput.disabled=true;btnCalculate.disabled=true;
  schoolList.innerHTML='<p class="empty-state">Belum ada data sekolah.</p>';
  if(userLocation){const radiusKm=parseInt(radiusSelect.value,10)/1000;summary.innerHTML=`Lokasi sudah dipilih. Radius aktif: <b>${radiusKm} km</b>.`;}
}

function clearSchoolMarkers(){schoolMarkers.forEach(marker=>map.removeLayer(marker));schoolMarkers=[];}
function clearSelectedSchoolView(){
  if(selectedSchoolMarker){map.removeLayer(selectedSchoolMarker);selectedSchoolMarker=null;}
  if(selectedSchoolLine){map.removeLayer(selectedSchoolLine);selectedSchoolLine=null;}
  resultBox.innerHTML="Jarak akan tampil setelah sekolah dipilih.";
}
function focusSchool(lat,lng,name){map.setView([lat,lng],17);L.popup().setLatLng([lat,lng]).setContent(`<b>${escapeHtml(name)}</b>`).openOn(map);}
function makeGoogleMapsRouteUrl(startLat,startLng,endLat,endLng){return `https://www.google.com/maps/dir/?api=1&origin=${startLat},${startLng}&destination=${endLat},${endLng}&travelmode=driving`;}
function calculateDistanceKm(lat1,lon1,lat2,lon2){
  const R=6371,dLat=toRadians(lat2-lat1),dLon=toRadians(lon2-lon1);
  const a=Math.sin(dLat/2)**2+Math.cos(toRadians(lat1))*Math.cos(toRadians(lat2))*Math.sin(dLon/2)**2;
  return R*(2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a)));
}
function toRadians(deg){return deg*Math.PI/180;}
function normalizeText(value){return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/[^A-Z0-9]+/g," ").replace(/\s+/g," ").trim();}
function getMatchScore(keyword,school){
  const text=school.searchText||"",compactText=text.replaceAll(" ",""),compactKeyword=keyword.replaceAll(" ","");
  const tokens=keyword.split(" ").filter(Boolean);
  let score=0;
  if(text.includes(keyword))score+=100;
  if(compactText.includes(compactKeyword))score+=90;
  tokens.forEach(token=>{if(text.includes(token))score+=15;if(compactText.includes(token))score+=10;});
  return score;
}
function stripDots(value){return String(value||"").replaceAll(".","");}
function getSelectedText(select){return select.selectedOptions&&select.selectedOptions[0]?select.selectedOptions[0].textContent:"";}
function escapeHtml(text){return String(text).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;");}
function escapeJs(text){return String(text).replace(/'/g,"\\'").replace(/"/g,"&quot;");}
