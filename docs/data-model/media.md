# Media

`media_asset` stores object-storage key and metadata only—never binary media. It supports images, documents, and video references. Ordered joins attach media to products, variants, vehicle bodies, and bundles. Sales-channel image selection references the same media asset through a real FK after migration 0003.

`product_option_media` additionally attaches ready media to an option or option choice, with presentation type, accessible alt text, and caption. It supports static image, gallery, video, overlay, before/after, and future 3D presentation without storing media binaries.
