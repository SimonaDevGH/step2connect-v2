<?php
/**
 * Plugin Name: S2C – Trasparenza AI Act per il chatbot AI Engine
 * Description: Avviso visibile alla prima interazione (Art. 50(1)/(5)) e marcatura leggibile dalla macchina delle risposte generate (Art. 50(2)) per il chatbot AI Engine di step2connect.it (v1).
 * Version:     1.0.0
 * Requires PHP: 7.4
 *
 * Installazione (una delle due, NON entrambe):
 *  - mu-plugin: copiare il file in wp-content/mu-plugins/ (via SFTP/SSH);
 *  - WPCode: Snippet PHP, "Esegui ovunque", incollare il codice SENZA la riga "<?php".
 * Rollback: rimuovere il file / disattivare lo snippet. Nessuna modifica a database o impostazioni del plugin.
 *
 * Testato sul sorgente di AI Engine 3.8.6 (hook: mwai_chatbot_params, mwai_stream_push).
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
// Guard su costante (non su function_exists: PHP dichiara le funzioni di primo livello
// già in compilazione, quindi function_exists() sarebbe sempre vero e i filtri non verrebbero mai registrati).
if ( defined( 'S2C_AIACT_SCHEMA' ) ) {
	return; // Già caricato (es. installato sia come mu-plugin sia come snippet).
}

define( 'S2C_AIACT_SCHEMA', 's2c-ai-disclosure/1' );
define( 'S2C_AIACT_GENERATOR', 'Step2Connect Assistente Virtuale (WordPress AI Engine, OpenAI)' );
define( 'S2C_AIACT_ROUTE_SUBMIT', '/mwai-ui/v1/chats/submit' );
define( 'S2C_AIACT_ROUTE_DISCUSSION', '/mwai-ui/v1/discussions/get' );

if ( ! function_exists( 's2c_aiact_texts' ) ) {
	/** Testi visibili (Art. 50(1) e 50(5)). */
	function s2c_aiact_texts() {
		return array(
			'startSentence'  => "Ciao! Sono l'Assistente Virtuale di Step2Connect, un sistema di intelligenza artificiale: le mie risposte sono generate automaticamente. Come posso aiutarti?",
			'textCompliance' => 'Stai parlando con un <strong>assistente basato su intelligenza artificiale</strong> (modelli OpenAI). Le risposte sono generate automaticamente e possono contenere errori: verifica sempre le informazioni importanti.',
		);
	}
}

if ( ! function_exists( 's2c_aiact_disclosure' ) ) {
	/** Blocco di marcatura leggibile dalla macchina (Art. 50(2)). */
	function s2c_aiact_disclosure( $model = null ) {
		return array(
			'ai_generated' => true,
			'schema'       => S2C_AIACT_SCHEMA,
			'generator'    => S2C_AIACT_GENERATOR,
			'model'        => $model ? (string) $model : null,
			'generated_at' => gmdate( 'c' ),
			'basis'        => 'EU AI Act Art. 50(2)',
		);
	}
}

/* 0) Memorizza il modello usato nella richiesta corrente (serve alla risposta non in streaming). */
add_filter(
	'mwai_ai_reply',
	function ( $reply, $query = null ) {
		if ( is_object( $query ) && ! empty( $query->model ) ) {
			$GLOBALS['s2c_aiact_model'] = (string) $query->model;
		}
		return $reply;
	},
	10,
	2
);

/* 1) Avviso visibile: sovrascrive startSentence e textCompliance di tutti i chatbot AI Engine. */
add_filter(
	'mwai_chatbot_params',
	function ( $params ) {
		if ( ! is_array( $params ) ) {
			return $params;
		}
		return array_merge( $params, s2c_aiact_texts() );
	},
	20
);

/* 2) Header HTTP sulla risposta del chatbot (vale sia in streaming sia senza). */
add_filter(
	'rest_pre_dispatch',
	function ( $result, $server, $request ) {
		if ( is_object( $request ) && method_exists( $request, 'get_route' )
			&& S2C_AIACT_ROUTE_SUBMIT === $request->get_route() && ! headers_sent() ) {
			header( 'X-AI-Generated: true' );
			header( 'X-AI-Disclosure: ' . S2C_AIACT_SCHEMA );
		}
		return $result;
	},
	10,
	3
);

/* 3) Streaming (configurazione attuale, stream: true): marcatura nell'evento finale "end". */
add_filter(
	'mwai_stream_push',
	function ( $data, $query = null ) {
		if ( ! is_array( $data ) || ( $data['type'] ?? '' ) !== 'end' || ! is_string( $data['data'] ?? null ) ) {
			return $data;
		}
		$final = json_decode( $data['data'], true );
		if ( ! is_array( $final ) || ! array_key_exists( 'reply', $final ) ) {
			return $data;
		}
		$model                 = ( is_object( $query ) && ! empty( $query->model ) ) ? $query->model : null;
		$disclosure            = s2c_aiact_disclosure( $model );
		$final['aiDisclosure'] = $disclosure;
		$data['data']          = wp_json_encode( $final );
		$data['aiDisclosure']  = $disclosure;
		return $data;
	},
	10,
	2
);

/* 4) Risposte non in streaming + esportazione della conversazione (discussions/get). */
add_filter(
	'rest_post_dispatch',
	function ( $response, $server, $request ) {
		if ( ! ( $response instanceof WP_REST_Response ) || ! is_object( $request ) || ! method_exists( $request, 'get_route' ) ) {
			return $response;
		}
		$route = $request->get_route();
		$data  = $response->get_data();

		if ( S2C_AIACT_ROUTE_SUBMIT === $route && is_array( $data ) && array_key_exists( 'reply', $data ) ) {
			$data['aiDisclosure'] = s2c_aiact_disclosure( $GLOBALS['s2c_aiact_model'] ?? null );
			$response->set_data( $data );
			$response->header( 'X-AI-Generated', 'true' );
			$response->header( 'X-AI-Disclosure', S2C_AIACT_SCHEMA );
		}

		if ( S2C_AIACT_ROUTE_DISCUSSION === $route && is_array( $data ) && ! empty( $data['chat']['messages'] ) ) {
			$raw      = $data['chat']['messages'];
			$messages = is_string( $raw ) ? json_decode( $raw, true ) : $raw;
			if ( is_array( $messages ) ) {
				foreach ( $messages as $i => $m ) {
					if ( is_array( $m ) && ( $m['role'] ?? '' ) === 'assistant' ) {
						$model                           = $m['extra']['model'] ?? ( $data['chat']['extra']['model'] ?? null );
						$messages[ $i ]['aiDisclosure'] = s2c_aiact_disclosure( $model );
					}
				}
				$data['chat']['messages'] = is_string( $raw ) ? wp_json_encode( $messages ) : $messages;
				$response->set_data( $data );
			}
		}
		return $response;
	},
	10,
	3
);

/* 5) Marcatura nel DOM: attributi data-* su ogni risposta del bot (.mwai-reply.mwai-ai). */
add_action(
	'wp_footer',
	function () {
		$schema = esc_js( S2C_AIACT_SCHEMA );
		echo "<script id=\"s2c-ai-act-marking\">(function(){var S='.mwai-reply.mwai-ai',P=false;"
			. "function m(){P=false;var n=document.querySelectorAll(S+':not([data-ai-generated])');"
			. "for(var i=0;i<n.length;i++){n[i].setAttribute('data-ai-generated','true');n[i].setAttribute('data-ai-disclosure','{$schema}');}}"
			. "function q(){if(!P){P=true;(window.requestAnimationFrame||setTimeout)(m);}}"
			. "if(!document.querySelector('.mwai-chatbot-container'))return;"
			. "m();new MutationObserver(q).observe(document.body,{childList:true,subtree:true});})();</script>\n";
	},
	99
);
