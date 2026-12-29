// The admin's fields and buttons: the merchant dashboard's round shapes, in the smaller size its tables need.

export const inputCls = 'w-full border border-[#E1E3EA] rounded-2xl px-3.5 py-2 text-sm bg-white text-[#373942] focus:outline-none focus:border-[#373942] disabled:text-gray-500';
/** One of a row of filters. */
export const filterPill = (on: boolean) => `inline-flex items-center gap-1.5 rounded-full border px-3.5 min-h-[34px] text-[13px] font-medium whitespace-nowrap transition ${on ? 'bg-[#373942] text-white border-[#373942]' : 'bg-white text-gray-600 border-[#E1E3EA] hover:bg-[#F4F5F9]'}`;
export const btnDark = 'inline-flex items-center justify-center gap-1.5 rounded-full bg-[#373942] text-white px-4 py-2 text-sm font-medium hover:bg-[#2A2C34] disabled:opacity-40 transition whitespace-nowrap';
export const btnLight = 'inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E1E3EA] bg-white px-4 py-2 text-sm font-medium text-[#373942] hover:bg-[#F4F5F9] disabled:opacity-40 transition whitespace-nowrap';
export const iconBtn = 'p-1.5 rounded-full text-gray-500 hover:text-[#373942] hover:bg-[#F0F1F6] disabled:opacity-30 transition';
