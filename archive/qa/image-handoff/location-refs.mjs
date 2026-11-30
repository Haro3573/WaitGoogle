// Reference locations (3x3 grid by line center), frozen 2026-11-30 from the capture JPEGs before scoring any
// location output on these ads. A '|' lists both cells when the center sits on a grid boundary.
export const locationRefs = {
  'atc-coach': [['Coach Outlet', 'top left'], ['Wishlist-Worthy Holiday Gifts', 'top right|middle right'],
    ['Add A Special Touch To Every Holiday Look', 'middle right'], ['Shop Now', 'bottom right']],
  'atc-uniqlo': [['Warmth Locked In', 'middle left'], ['Women’s Winter Coats', 'middle right'],
    ['Stay comfortable in everyday coats', 'middle right'], ['Shop Now', 'bottom right']],
  'h2-levi-sale': [['72-HOUR FLASH SALE', 'middle left'], ['Up to 65% Off Sale Styles', 'middle left'],
    ['SHOP NOW', 'bottom left'], ['Sale Styles: Up to 65% Off', 'middle right'],
    ['The 72-Hour Flash Sale won’t last long', 'middle right']],
  'h4-clinique': [['Clinique Smart Clinical', 'middle center|middle right'], ['smart clinical repair', 'middle left'],
    ['Clinique', 'bottom center']]
};
