export const NOTICE_VERSION="2026-12-16.2";
export function privacyConfig(){
 const name=process.env.PRIVACY_CONTROLLER_NAME?.trim()??"Abraham Alexis Gomez Arrazate",address=process.env.PRIVACY_CONTROLLER_ADDRESS?.trim()??"Avenida de la Huerta 547, interior 106, La Venta del Astillero, C.P. 45221, Zapopan, Jalisco, México",email=process.env.PRIVACY_CONTACT_EMAIL?.trim()??"agsolutions96@gmail.com";
 const ready=!!name&&!!address&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
 return {name,address,email,ready,version:NOTICE_VERSION};
}
