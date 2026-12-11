shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_disabled, specular_schlick_ggx;

uniform bool is_pool = false;
uniform bool use_depth_tex = false;
uniform sampler2D depth_tex : filter_linear, repeat_disable;
uniform vec2 lake_min = vec2(280.0, -128.0);
uniform vec2 lake_size = vec2(202.0, 124.0);
uniform float max_depth = 12.0;

uniform vec4 shallow_color : source_color = vec4(0.16, 0.78, 0.86, 0.62);
uniform vec4 mid_color : source_color = vec4(0.05, 0.46, 0.50, 0.80);
uniform vec4 deep_color : source_color = vec4(0.02, 0.16, 0.28, 0.91);
uniform vec4 foam_color : source_color = vec4(0.88, 0.96, 1.0, 0.85);
uniform vec3 sky_reflect_color : source_color = vec3(0.55, 0.80, 0.98);
uniform float wave_speed = 0.55;
uniform float wave_scale = 0.04;
uniform float normal_strength = 0.36;

varying vec3 v_world_pos;

float hash21(vec2 p) {
	p = fract(p * vec2(127.1, 311.7));
	p += dot(p, p + 34.12);
	return fract(p.x * p.y);
}

float noise2d(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
		mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
		u.y
	);
}

float ripple_height(vec2 xz, float t) {
	float w1 = noise2d(xz * 0.45 + vec2(t * 0.6, t * 0.35));
	float w2 = noise2d(xz * 0.95 - vec2(t * 0.45, -t * 0.52));
	float w3 = sin(xz.x * 1.4 + t * 2.1) * cos(xz.y * 1.1 - t * 1.6) * 0.15;
	return (w1 * 0.55 + w2 * 0.45 + w3);
}

void vertex() {
	vec3 wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float t = TIME * wave_speed;
	float amp = is_pool ? wave_scale * 0.45 : wave_scale;
	VERTEX.y += (ripple_height(wp.xz, t) - 0.5) * amp;
	v_world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float t = TIME * wave_speed;
	float eps = 0.18;
	float h0 = ripple_height(v_world_pos.xz, t);
	float hx = ripple_height(v_world_pos.xz + vec2(eps, 0.0), t);
	float hz = ripple_height(v_world_pos.xz + vec2(0.0, eps), t);

	vec3 tangent_n = normalize(vec3((h0 - hx) * normal_strength / eps, 1.0, (h0 - hz) * normal_strength / eps));
	if (!FRONT_FACING) {
		tangent_n = -tangent_n;
	}
	NORMAL = normalize((VIEW_MATRIX * vec4(tangent_n, 0.0)).xyz);

	float depth_n = 0.18;
	if (use_depth_tex) {
		vec2 duv = clamp((v_world_pos.xz - lake_min) / lake_size, vec2(0.0), vec2(1.0));
		depth_n = clamp(texture(depth_tex, duv).r, 0.0, 1.0);
	} else if (is_pool) {
		depth_n = 0.14;
	}

	float ndotv = abs(dot(NORMAL, VIEW));
	float fresnel = pow(1.0 - clamp(ndotv, 0.0, 1.0), 4.0);

	if (!FRONT_FACING) {
		// Underwater camera looking UP: Snell's window + sunlit ripple caustics so boat hulls & sky shimmer overhead
		float snell = smoothstep(0.42, 0.86, ndotv);
		float caustic = smoothstep(0.45, 0.92, h0);
		vec3 under_deep = vec3(0.04, 0.24, 0.36);
		vec3 under_sun = mix(vec3(0.28, 0.74, 0.86), sky_reflect_color * 1.05, 0.45);
		vec3 up_col = mix(under_deep, under_sun, snell);
		up_col += vec3(0.18, 0.32, 0.36) * caustic * (0.35 + snell * 0.65);
		ALBEDO = up_col;
		ALPHA = mix(0.68, 0.26, snell);
		ROUGHNESS = 0.08;
		METALLIC = 0.04;
		SPECULAR = 0.75;
	} else {
		float d_mid = smoothstep(0.04, 0.34, depth_n);
		float d_abyss = smoothstep(0.32, 0.92, depth_n);
		vec4 col_a = mix(shallow_color, mid_color, d_mid);
		vec4 depth_col = mix(col_a, deep_color, d_abyss);

		vec3 water_tint = mix(depth_col.rgb, depth_col.rgb * 1.12, clamp(h0 * 0.35, 0.0, 0.35));
		float foam_mask = smoothstep(0.76, 0.92, h0);
		float shore_zone = 1.0 - smoothstep(0.03, 0.14, depth_n);
		float edge_uv = max(abs(UV.x - 0.5), abs(UV.y - 0.5)) * 2.0;
		float shore_foam = (use_depth_tex ? shore_zone : smoothstep(0.86, 0.99, edge_uv)) * noise2d(v_world_pos.xz * 2.0 + t);

		vec3 final_col = mix(water_tint, sky_reflect_color, fresnel * 0.72);
		final_col = mix(final_col, foam_color.rgb, clamp(foam_mask * 0.20 + shore_foam * 0.42, 0.0, 0.72));

		ALBEDO = final_col;
		ALPHA = clamp(mix(depth_col.a, 0.94, fresnel * 0.52 + shore_foam * 0.24), 0.52, 0.95);
		ROUGHNESS = is_pool ? 0.04 : 0.055;
		METALLIC = 0.10;
		SPECULAR = 0.92;
	}
}
