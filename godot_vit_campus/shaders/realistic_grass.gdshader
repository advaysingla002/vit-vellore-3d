shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform vec3 player_pos = vec3(0.0, 0.0, 0.0);
uniform float bend_radius = 1.8;
uniform float bend_strength = 0.36;
uniform float wind_speed = 1.65;
uniform float wind_strength = 0.18;
uniform float fade_start = 85.0;
uniform float fade_end = 130.0;
uniform vec3 root_color : source_color = vec3(0.08, 0.24, 0.05);
uniform vec3 tip_color : source_color = vec3(0.22, 0.48, 0.12);

varying float v_height;
varying vec3 v_inst_tint;

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float value_noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	float a = hash21(i);
	float b = hash21(i + vec2(1.0, 0.0));
	float c = hash21(i + vec2(0.0, 1.0));
	float d = hash21(i + vec2(1.0, 1.0));
	return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

void vertex() {
	vec3 world_origin = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	float h = clamp(UV.y, 0.0, 1.0);
	v_height = h;
	v_inst_tint = clamp(COLOR.rgb, vec3(0.65), vec3(1.0));

	// Safe distance culling without zero-scaling triangles to avoid NaN derivatives
	float cam_dist = length(world_origin - CAMERA_POSITION_WORLD);
	float dist_scale = clamp(1.0 - smoothstep(fade_start, fade_end, cam_dist), 0.05, 1.0);
	if (cam_dist > fade_end) {
		VERTEX.y -= 12.0;
	} else {
		VERTEX *= dist_scale;
	}

	// Flowing gust wave across campus lawns
	float t = TIME * wind_speed;
	float gust = value_noise(world_origin.xz * 0.08 + vec2(t * 0.5, t * 0.22));
	float sway_x = sin(t + world_origin.x * 0.32 + world_origin.z * 0.20) * wind_strength * (0.4 + gust);
	float sway_z = cos(t * 0.85 + world_origin.z * 0.28) * (wind_strength * 0.65) * (0.4 + gust);

	float flex = h * h;
	VERTEX.x += sway_x * flex * dist_scale;
	VERTEX.z += sway_z * flex * dist_scale;

	// Safe player / vehicle bend displacement (guarded against zero length)
	vec2 delta = world_origin.xz - player_pos.xz;
	float p_dist = length(delta);
	if (p_dist < bend_radius && p_dist > 0.01) {
		float ratio = clamp(1.0 - (p_dist / max(bend_radius, 0.01)), 0.0, 1.0);
		float push = ratio * ratio * bend_strength * flex;
		vec2 dir = delta / p_dist;
		VERTEX.x += dir.x * push;
		VERTEX.z += dir.y * push;
		VERTEX.y -= push * 0.35;
	}

	NORMAL = vec3(0.0, 1.0, 0.0);
}

void fragment() {
	float h_blend = smoothstep(0.0, 1.0, clamp(v_height, 0.0, 1.0));
	vec3 base = mix(root_color, tip_color, h_blend);
	vec3 tinted = base * mix(vec3(0.78), vec3(1.0), v_inst_tint);
	ALBEDO = clamp(tinted, vec3(0.04, 0.14, 0.03), vec3(0.24, 0.50, 0.14));
	ROUGHNESS = 0.85;
	SPECULAR = 0.15;
	METALLIC = 0.0;
}
