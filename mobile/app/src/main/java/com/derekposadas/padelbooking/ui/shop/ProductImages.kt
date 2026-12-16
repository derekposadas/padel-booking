package com.derekposadas.padelbooking.ui.shop

import com.derekposadas.padelbooking.R

// Archivo generado por web/scripts/render-product-images.mjs: no editar a mano.
// Fotos de los productos sacadas de los mismos modelos 3D de la web.

/** Nombre del producto en minúsculas, sin acentos y con "_" (igual que el script). */
internal fun productSlug(name: String): String =
    java.text.Normalizer.normalize(name, java.text.Normalizer.Form.NFD)
        .replace(Regex("\\p{M}+"), "")
        .lowercase()
        .replace(Regex("[^a-z0-9]+"), "_")
        .trim('_')

internal val productImages: Map<String, Int> = mapOf(
    "bullpadel_vertex_04" to R.drawable.product_bullpadel_vertex_04,
    "adidas_metalbone_3_3" to R.drawable.product_adidas_metalbone_3_3,
    "nox_at10_genius_18k" to R.drawable.product_nox_at10_genius_18k,
    "head_delta_pro" to R.drawable.product_head_delta_pro,
    "nox_ml10_pro_cup" to R.drawable.product_nox_ml10_pro_cup,
    "babolat_contact" to R.drawable.product_babolat_contact,
    "bote_de_3_pelotas" to R.drawable.product_bote_de_3_pelotas,
    "paletero_del_club" to R.drawable.product_paletero_del_club,
    "overgrip_pack_de_3" to R.drawable.product_overgrip_pack_de_3,
    "munequeras_pareja" to R.drawable.product_munequeras_pareja,
)
