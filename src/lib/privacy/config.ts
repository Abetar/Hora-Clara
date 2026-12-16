export const NOTICE_VERSION="2026-12-16.1";
export function privacyConfig(){
 const name=process.env.PRIVACY_CONTROLLER_NAME?.trim()??"",address=process.env.PRIVACY_CONTROLLER_ADDRESS?.trim()??"",email=process.env.PRIVACY_CONTACT_EMAIL?.trim()??"";
 const ready=!!name&&!!address&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
 return {name,address,email,ready,version:NOTICE_VERSION};
}
