shader_type canvas_item;

uniform sampler2D map_tex : filter_linear_mipmap, repeat_disable;
uniform bool has_map_tex = false;
uniform vec2 map_min_xz = vec2(-240.0, -960.0);
uniform float map_world_size = 1520.0;

uniform vec2 player_xz = vec2(0.0, 50.0);
uniform vec2 cam_fwd_xz = vec2(0.0, -1.0);
uniform float meters_per_px = 0.88;
uniform vec2 radar_size_px = vec2(260.0, 175.0);
uniform vec2 player_anchor_uv = vec2(0.5, 0.72);

uniform float interior_mode = 0.0;
uniform bool full_map_mode = false;
uniform float full_zoom = 1.0;

vec3 stylize_gta_color(vec3 col, float edge) {
	float max_c = max(col.r, max(col.g, col.b));
	float min_c = min(col.r, min(col.g, col.b));
	float lum = dot(col, vec3(0.299, 0.587, 0.114));

	// Water (VIT Lake, Olympic Pool) -> deep GTA radar blue
	if (col.b > col.r * 1.15 && col.b > col.g * 0.90 && col.b > 0.20) {
		float shallow_mix = clamp((col.g - col.r) * 2.2, 0.0, 1.0);
		return mix(vec3(0.07, 0.34, 0.56), vec3(0.14, 0.50, 0.68), shallow_mix);
	}

	// Landmass & grass -> dark charcoal slate
	if (col.g > col.r * 1.06 && col.g > col.b * 1.05 && lum < 0.62) {
		float turf = clamp((col.g - col.r) * 3.5, 0.0, 1.0);
		return mix(vec3(0.10, 0.115, 0.135), vec3(0.135, 0.165, 0.145), turf);
	}

	// Neutral roads & subways -> crisp light-grey GTA V road tone
	float sat_span = max_c - min_c;
	if (sat_span < 0.09 && lum >= 0.07 && lum <= 0.36) {
		return vec3(0.55, 0.57, 0.61);
	}

	// Sidewalks / plazas / architectural footprints with crisp edge lines
	if (lum > 0.36) {
		vec3 bld = mix(vec3(0.26, 0.29, 0.33), vec3(0.36, 0.39, 0.44), clamp((lum - 0.36) * 1.4, 0.0, 1.0));
		return mix(bld, vec3(0.68, 0.72, 0.78), smoothstep(0.06, 0.24, edge));
	}

	vec3 base = vec3(0.13, 0.15, 0.18);
	return mix(base, vec3(0.46, 0.50, 0.55), smoothstep(0.08, 0.26, edge));
}

void fragment() {
	if (interior_mode > 0.5 && !full_map_mode) {
		vec2 rel_px = (UV - player_anchor_uv) * radar_size_px;
		vec2 cam_right = vec2(-cam_fwd_xz.y, cam_fwd_xz.x);
		vec2 world_xz = player_xz + (cam_right * rel_px.x - cam_fwd_xz * rel_px.y) * meters_per_px;

		vec2 g1 = abs(fract(world_xz * 0.25 - 0.5) - 0.5) / 0.25;
		vec2 g2 = abs(fract(world_xz * 0.05 - 0.5) - 0.5) / 0.05;
		float minor_line = 1.0 - smoothstep(0.0, 0.28, min(g1.x, g1.y));
		float major_line = 1.0 - smoothstep(0.0, 0.45, min(g2.x, g2.y));
		vec3 col = vec3(0.07, 0.14, 0.18);
		col = mix(col, vec3(0.12, 0.27, 0.34), minor_line * 0.55);
		col = mix(col, vec3(0.22, 0.52, 0.64), major_line * 0.75);
		COLOR = vec4(col, 0.94);
	} else {
		vec2 map_uv;
		if (full_map_mode) {
			map_uv = UV;
		} else {
			vec2 rel_px = (UV - player_anchor_uv) * radar_size_px;
			vec2 cam_right = vec2(-cam_fwd_xz.y, cam_fwd_xz.x);
			vec2 world_xz = player_xz + (cam_right * rel_px.x - cam_fwd_xz * rel_px.y) * meters_per_px;
			map_uv = (world_xz - map_min_xz) / map_world_size;
		}

		if (map_uv.x < 0.0 || map_uv.x > 1.0 || map_uv.y < 0.0 || map_uv.y > 1.0 || !has_map_tex) {
			COLOR = vec4(0.09, 0.105, 0.125, 0.95);
		} else {
			float texel = 1.0 / 2048.0;
			vec3 c = texture(map_tex, map_uv).rgb;
			vec3 cx = texture(map_tex, map_uv + vec2(texel, 0.0)).rgb;
			vec3 cy = texture(map_tex, map_uv + vec2(0.0, texel)).rgb;
			float edge = length(c - cx) + length(c - cy);
			vec3 styled = stylize_gta_color(c, edge);
			// Faint tactical grid overlay
			vec2 w_approx = map_uv * map_world_size;
			vec2 g = abs(fract(w_approx * 0.01 - 0.5) - 0.5);
			float gline = 1.0 - smoothstep(0.0, 0.018 * (full_map_mode ? 1.0 / max(full_zoom, 0.5) : 1.0), min(g.x, g.y));
			styled = mix(styled, vec3(0.26, 0.32, 0.40), gline * 0.22);
			COLOR = vec4(styled, 0.96);
		}
	}
}
